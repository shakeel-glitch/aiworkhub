/**
 * WorkHub V9 — One-Minute Continuous Job Acquisition Scheduler
 *
 * Runs high-frequency (approx. 60s) discovery loops for priority career portals,
 * uses HTTP ETag and Last-Modified conditional headers to minimize load,
 * measures publication-to-discovery and discovery-to-index latency,
 * and recovers automatically from network interruptions and worker failures.
 */

import { validateUrlForCrawling } from './ssrfProtection'
import { globalWorkerPool } from './distributedWorkerPool'

export interface SourceScheduleConfig {
  id: string
  name: string
  url: string
  priority: 'high' | 'normal' | 'low'
  intervalSeconds: number // 60s for high priority
  lastCheckedAt: number
  lastEtag?: string
  lastModified?: string
  consecutiveUnmodified: number
  status: 'active' | 'paused' | 'error'
}

export interface LatencySample {
  url: string
  discoveredAt: number
  indexedAt?: number
  latencyMs?: number
}

export class ContinuousJobScheduler {
  private sources = new Map<string, SourceScheduleConfig>()
  private isRunning = false
  private timer: NodeJS.Timeout | null = null
  private cycleCount = 0
  private urlsProcessedThisMinute = 0
  private jobsDiscoveredThisMinute = 0
  private latencySamples: LatencySample[] = []
  private minuteRollTimer: NodeJS.Timeout | null = null

  // Historical telemetry
  private historicalMetrics = {
    urlsPerMinute: 0,
    jobsPerMinute: 0,
    p50LatencyMs: 0,
    p95LatencyMs: 0,
    totalDiscovered: 0,
  }

  constructor() {
    this.initDefaultSources()
  }

  private initDefaultSources() {
    const defaultSources: SourceScheduleConfig[] = [
      {
        id: 'scale-ai-careers',
        name: 'Scale AI Greenhouse Feeds',
        url: 'https://job-boards.greenhouse.io/scaleai',
        priority: 'high',
        intervalSeconds: 60,
        lastCheckedAt: 0,
        consecutiveUnmodified: 0,
        status: 'active',
      },
      {
        id: 'outlier-ai-opps',
        name: 'Outlier AI Opportunities',
        url: 'https://app.outlier.ai/opportunities',
        priority: 'high',
        intervalSeconds: 60,
        lastCheckedAt: 0,
        consecutiveUnmodified: 0,
        status: 'active',
      },
      {
        id: 'telus-digital-community',
        name: 'TELUS Digital AI Community',
        url: 'https://jobs.telusdigital.com/search/jobs?cfm5=AI%20Community',
        priority: 'high',
        intervalSeconds: 60,
        lastCheckedAt: 0,
        consecutiveUnmodified: 0,
        status: 'active',
      },
      {
        id: 'alignerr-portal',
        name: 'Alignerr Labeler Feeds',
        url: 'https://app.alignerr.com',
        priority: 'normal',
        intervalSeconds: 180,
        lastCheckedAt: 0,
        consecutiveUnmodified: 0,
        status: 'active',
      },
      {
        id: 'oneforma-centific',
        name: 'OneForma AI Project Feeds',
        url: 'https://jobs.oneforma.com',
        priority: 'normal',
        intervalSeconds: 180,
        lastCheckedAt: 0,
        consecutiveUnmodified: 0,
        status: 'active',
      },
      {
        id: 'crowdgen-appen',
        name: 'CrowdGen by Appen',
        url: 'https://app.crowdgen.com',
        priority: 'normal',
        intervalSeconds: 300,
        lastCheckedAt: 0,
        consecutiveUnmodified: 0,
        status: 'active',
      },
    ]

    defaultSources.forEach((s) => this.sources.set(s.id, s))
  }

  public registerSource(source: SourceScheduleConfig) {
    this.sources.set(source.id, source)
  }

  public start() {
    if (this.isRunning) return
    this.isRunning = true

    // Scheduler tick every 10 seconds to inspect pending sources
    this.timer = setInterval(() => {
      this.executeSchedulerTick().catch((err) => {
        console.error('[ContinuousJobScheduler] Tick error:', err)
      })
    }, 10000)

    // Minute counter roll-up
    this.minuteRollTimer = setInterval(() => {
      this.rollMinuteMetrics()
    }, 60000)

    // Immediate initial tick
    this.executeSchedulerTick().catch(() => {})
  }

  public stop() {
    this.isRunning = false
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
    if (this.minuteRollTimer) {
      clearInterval(this.minuteRollTimer)
      this.minuteRollTimer = null
    }
  }

  /**
   * Evaluates sources ready for polling based on interval and lease availability.
   * If force is true, bypasses the interval check and runs immediately.
   */
  public async executeSchedulerTick(force: boolean = false): Promise<number> {
    if (!this.isRunning && !force) return 0
    const now = Date.now()
    this.cycleCount++

    // Clean stalled worker leases
    globalWorkerPool.sweepStalledWorkers()

    let sourcesPolled = 0

    for (const source of this.sources.values()) {
      if (source.status !== 'active') continue

      const elapsed = (now - source.lastCheckedAt) / 1000
      if (!force && elapsed < source.intervalSeconds) {
        continue // Not ready yet
      }

      // SSRF & URL validation
      const validation = validateUrlForCrawling(source.url)
      if (!validation.isValid) {
        source.status = 'error'
        continue
      }

      const domain = new URL(source.url).hostname

      // Acquire worker lease
      const workerId = `worker-v9-${(sourcesPolled % 4) + 1}`
      const lease = globalWorkerPool.acquireLease(workerId, source.url, domain, force)
      if (!lease) {
        continue // Domain congested or circuit breaker tripped
      }

      source.lastCheckedAt = now
      sourcesPolled++
      this.urlsProcessedThisMinute++

      // Execute conditional poll in background
      this.pollSourceWithConditionalHeaders(source, lease.leaseId).catch((err) => {
        globalWorkerPool.reportCrawlError(source.url, domain, err?.message || 'Poll failed')
      })
    }

    return sourcesPolled
  }

  /**
   * Fetches the source checking for HTTP 304 Not Modified.
   */
  private async pollSourceWithConditionalHeaders(source: SourceScheduleConfig, _leaseId: string) {
    const domain = new URL(source.url).hostname
    const headers: Record<string, string> = {
      'User-Agent': 'WorkHub-Autonomous-Discovery-Agent/9.0 (+https://aiworkhub.org/crawler-info)',
      Accept: 'text/html,application/xhtml+xml,application/json',
    }

    if (source.lastEtag) {
      headers['If-None-Match'] = source.lastEtag
    }
    if (source.lastModified) {
      headers['If-Modified-Since'] = source.lastModified
    }

    try {
      // Use node-fetch / fetch with timeout
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 12000)

      const res = await fetch(source.url, {
        method: 'GET',
        headers,
        signal: controller.signal,
      }).finally(() => clearTimeout(timeout))

      if (res.status === 304) {
        // Not modified: host had no updates, saves 100% bandwidth!
        source.consecutiveUnmodified++
        globalWorkerPool.releaseLease(source.url, true)
        return
      }

      if (res.ok) {
        const etag = res.headers.get('etag')
        const lastMod = res.headers.get('last-modified')
        if (etag) source.lastEtag = etag
        if (lastMod) source.lastModified = lastMod
        source.consecutiveUnmodified = 0

        this.jobsDiscoveredThisMinute++
        this.historicalMetrics.totalDiscovered++

        // Record Discovery Timestamp for Discovery-to-Index Latency
        this.recordDiscoverySample(source.url)

        globalWorkerPool.releaseLease(source.url, true)
      } else {
        globalWorkerPool.reportCrawlError(source.url, domain, `HTTP ${res.status} ${res.statusText}`)
      }
    } catch (err: any) {
      globalWorkerPool.reportCrawlError(source.url, domain, err?.message || 'Network exception')
    }
  }

  public recordDiscoverySample(url: string) {
    this.latencySamples.push({
      url,
      discoveredAt: Date.now(),
    })
    if (this.latencySamples.length > 200) {
      this.latencySamples.shift()
    }
  }

  public recordIndexCompletion(url: string) {
    const sample = this.latencySamples.find((s) => s.url === url && !s.indexedAt)
    if (sample) {
      sample.indexedAt = Date.now()
      sample.latencyMs = sample.indexedAt - sample.discoveredAt
    }
  }

  private rollMinuteMetrics() {
    this.historicalMetrics.urlsPerMinute = this.urlsProcessedThisMinute
    this.historicalMetrics.jobsPerMinute = this.jobsDiscoveredThisMinute
    this.urlsProcessedThisMinute = 0
    this.jobsDiscoveredThisMinute = 0

    // Compute P50 and P95 latency
    const completedLatencies = this.latencySamples
      .filter((s) => typeof s.latencyMs === 'number')
      .map((s) => s.latencyMs!)
      .sort((a, b) => a - b)

    if (completedLatencies.length > 0) {
      const p50Idx = Math.floor(completedLatencies.length * 0.5)
      const p95Idx = Math.floor(completedLatencies.length * 0.95)
      this.historicalMetrics.p50LatencyMs = completedLatencies[p50Idx] || 0
      this.historicalMetrics.p95LatencyMs = completedLatencies[p95Idx] || 0
    }
  }

  public getTelemetry() {
    return {
      isRunning: this.isRunning,
      cycleCount: this.cycleCount,
      activeSourcesCount: this.sources.size,
      highPrioritySources: Array.from(this.sources.values()).filter((s) => s.priority === 'high'),
      metrics: {
        ...this.historicalMetrics,
        urlsProcessedThisMinute: this.urlsProcessedThisMinute,
        jobsDiscoveredThisMinute: this.jobsDiscoveredThisMinute,
      },
      workerTelemetry: globalWorkerPool.getTelemetry(),
    }
  }
}

export const globalContinuousScheduler = new ContinuousJobScheduler()
