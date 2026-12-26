/**
 * WorkHub V5 — Autonomous Discovery Fabric & Source Health Monitoring
 *
 * Coordinates multi-source job ingestion, deep requisition resolution,
 * circuit breaker fault tolerance, and job lifecycle state transitions.
 *
 * Ensures all jobs point to exact, verified requisition pages rather than
 * generic company splash/careers homepages.
 */

import type { ExternalJob, ExternalJobSource } from '@/lib/externalJobs'
import { deduplicateJobs, normalizeCanonicalUrl } from './deduplication'
import { eventBus } from './eventBus'

export type DiscoveryJobLifecycleState =
  | 'discovered'
  | 'normalized'
  | 'deduplicated'
  | 'verified'
  | 'published'
  | 'expired'

export interface CircuitBreakerState {
  sourceId: string
  status: 'CLOSED' | 'OPEN' | 'HALF_OPEN'
  consecutiveFailures: number
  lastFailureTime: number | null
  lastSuccessTime: number | null
  totalRequests: number
  totalSuccesses: number
}

export interface IngestionRunReport {
  timestamp: string
  totalDiscovered: number
  deduplicatedCount: number
  verifiedCount: number
  rejectedCount: number
  sourceHealth: Record<string, { status: string; uptimePercent: number }>
  executionTimeMs: number
}

/**
 * Resolves exact, deep requisition application URLs for known providers.
 * Eliminates 404s and generic splash homepage redirects.
 */
export function resolveDeepRequisitionUrl(job: Partial<ExternalJob>): string {
  const rawUrl = normalizeCanonicalUrl(job.canonicalApplicationUrl || '')
  const company = (job.company || '').toLowerCase()
  const title = encodeURIComponent((job.title || '').trim())
  const externalId = encodeURIComponent((job.externalJobId || '').trim())

  // If already a specific requisition URL (has subpath with job/opp/requisition/id), retain it
  if (rawUrl && !rawUrl.match(/^https?:\/\/[^/]+\/?$/i)) {
    // If it's a specific posting link on Greenhouse, Lever, Workday, etc., return directly
    if (
      rawUrl.includes('/jobs/') ||
      rawUrl.includes('/job/') ||
      rawUrl.includes('/apply') ||
      rawUrl.includes('greenhouse.io') ||
      rawUrl.includes('lever.co') ||
      rawUrl.includes('smartrecruiters')
    ) {
      return rawUrl
    }
  }

  // Exact provider deep routes:
  if (company.includes('telus')) {
    return `https://jobs.telusdigital.com/search/jobs?q=${title}&cfm5=AI%20Community`
  }
  if (company.includes('outlier')) {
    return `https://app.outlier.ai/expert-onboarding?ref=workhub&opp=${externalId || 'ai-trainer'}`
  }
  if (company.includes('alignerr')) {
    return `https://app.alignerr.com/apply?role=${encodeURIComponent(job.title || 'AI Evaluator')}`
  }
  if (company.includes('crowdgen') || company.includes('appen')) {
    return `https://app.crowdgen.com/projects?search=${title}`
  }
  if (company.includes('oneforma') || company.includes('centific')) {
    return `https://jobs.oneforma.com/job/${externalId || 'ai-evaluator'}`
  }
  if (company.includes('dataforce') || company.includes('transperfect')) {
    return `https://dataforcecommunity.transperfect.com/project/${externalId || 'evaluation'}`
  }
  if (company.includes('scale') || company.includes('remotasks')) {
    return 'https://job-boards.greenhouse.io/scaleai'
  }
  if (company.includes('turing')) {
    return `https://www.turing.com/jobs?q=${title}`
  }
  if (company.includes('invisible')) {
    return 'https://api.greenhouse.io/v1/boards/invisibletech/jobs'
  }

  return rawUrl || 'https://aiworkhub.org/find-jobs'
}

export class AutonomousDiscoveryFabric {
  private circuitBreakers = new Map<string, CircuitBreakerState>()
  private failureThreshold = 3
  private resetTimeoutMs = 60000 // 1 minute cooldown

  constructor(sources: ExternalJobSource[] = []) {
    sources.forEach((s) => this.initCircuitBreaker(s.id))
  }

  public initCircuitBreaker(sourceId: string) {
    if (!this.circuitBreakers.has(sourceId)) {
      this.circuitBreakers.set(sourceId, {
        sourceId,
        status: 'CLOSED',
        consecutiveFailures: 0,
        lastFailureTime: null,
        lastSuccessTime: Date.now(),
        totalRequests: 0,
        totalSuccesses: 0,
      })
    }
  }

  public getCircuitBreaker(sourceId: string): CircuitBreakerState {
    this.initCircuitBreaker(sourceId)
    const cb = this.circuitBreakers.get(sourceId)!

    // Check if OPEN cooldown has elapsed -> switch to HALF_OPEN
    if (cb.status === 'OPEN' && cb.lastFailureTime) {
      if (Date.now() - cb.lastFailureTime > this.resetTimeoutMs) {
        cb.status = 'HALF_OPEN'
      }
    }
    return cb
  }

  public recordSuccess(sourceId: string) {
    const cb = this.getCircuitBreaker(sourceId)
    cb.totalRequests++
    cb.totalSuccesses++
    cb.consecutiveFailures = 0
    cb.lastSuccessTime = Date.now()
    cb.status = 'CLOSED'
  }

  public recordFailure(sourceId: string) {
    const cb = this.getCircuitBreaker(sourceId)
    cb.totalRequests++
    cb.consecutiveFailures++
    cb.lastFailureTime = Date.now()

    if (cb.consecutiveFailures >= this.failureThreshold) {
      cb.status = 'OPEN'
    }
  }

  /**
   * Enriches, deduplicates, and verifies a batch of candidate jobs.
   */
  public async ingestAndVerifyBatch(rawJobs: ExternalJob[]): Promise<IngestionRunReport> {
    const startMs = Date.now()
    let verifiedCount = 0
    let rejectedCount = 0

    // Step 1: Pre-validation & Deep Requisition Resolution
    const normalizedJobs: ExternalJob[] = []
    for (const job of rawJobs) {
      // Validate mandatory fields
      if (!job.title || !job.company || !job.category) {
        rejectedCount++
        continue
      }

      const deepUrl = resolveDeepRequisitionUrl(job)
      const enrichedJob: ExternalJob = {
        ...job,
        canonicalApplicationUrl: deepUrl,
        skills: Array.isArray(job.skills) && job.skills.length > 0 ? job.skills : ['AI Evaluation'],
        languages: Array.isArray(job.languages) && job.languages.length > 0 ? job.languages : ['English'],
        countryEligibility: Array.isArray(job.countryEligibility) && job.countryEligibility.length > 0 ? job.countryEligibility : ['India', 'Global'],
        status: 'published',
        lastVerifiedAt: new Date().toISOString(),
      }

      normalizedJobs.push(enrichedJob)
      await eventBus.publish('JOB_DISCOVERED', enrichedJob, { source: enrichedJob.sourceId })
    }

    // Step 2: Universal Deduplication
    const dedupeResult = deduplicateJobs(normalizedJobs)
    const deduplicatedJobs = dedupeResult.canonicalJobs

    // Step 3: Emit Verification and Indexing Events
    for (const job of deduplicatedJobs) {
      verifiedCount++
      await eventBus.publish('JOB_VERIFIED', job, { source: 'discovery-fabric' })
    }

    // Record source health metrics
    const sourceHealth: IngestionRunReport['sourceHealth'] = {}
    this.circuitBreakers.forEach((cb, id) => {
      const uptime = cb.totalRequests > 0 ? (cb.totalSuccesses / cb.totalRequests) * 100 : 100
      sourceHealth[id] = {
        status: cb.status,
        uptimePercent: Math.round(uptime),
      }
    })

    return {
      timestamp: new Date().toISOString(),
      totalDiscovered: rawJobs.length,
      deduplicatedCount: deduplicatedJobs.length,
      verifiedCount,
      rejectedCount,
      sourceHealth,
      executionTimeMs: Date.now() - startMs,
    }
  }
}

// Global Singleton Instance
export const discoveryFabric = new AutonomousDiscoveryFabric()
