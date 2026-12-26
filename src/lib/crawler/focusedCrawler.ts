/**
 * WorkHub V7 — Autonomous Focused Crawler Engine
 *
 * Pulls prioritized tasks from the crawler frontier, performs polite concurrent
 * fetches, respects robots.txt and SSRF defenses, feeds outlinks to the discovery
 * coordinator, and passes job details to the requisition extractor.
 */

import { globalCrawlerFrontier, type CrawlTask } from './crawlerFrontier'
import { globalPolitenessGuard, MAX_RESPONSE_BYTES } from './domainPoliteness'
import { classifyPageRelevance, type PageClassificationResult } from './relevanceClassifier'
import { globalDiscoveryCoordinator } from '../internetDiscovery/discoveryCoordinator'
import { globalRequisitionExtractor } from '../intelligence/globalRequisitionExtractor'
import { globalJobLifecycle } from '../intelligence/globalJobLifecycle'
import { globalCrawlPriority } from './crawlPriorityEngine'
import { globalAdaptiveScheduler } from './adaptiveScheduler'

export interface CrawlExecutionResult {
  taskId: string
  url: string
  classification: PageClassificationResult['classification']
  linksFound: number
  jobExtracted: boolean
  jobTitle?: string
  executionTimeMs: number
}

export class FocusedCrawlerEngine {
  public isRunning = false
  private totalPagesCrawled = 0
  private totalJobsExtracted = 0
  private totalErrors = 0

  /**
   * Executes a single polite crawl iteration on the highest-priority pending task.
   */
  public async executeCrawlStep(): Promise<CrawlExecutionResult | null> {
    const startMs = Date.now()
    const task: CrawlTask | null = globalCrawlerFrontier.leaseNext(45000)
    if (!task) return null

    // 1. SSRF Safety Check
    if (!globalPolitenessGuard.validateUrlSafety(task.url)) {
      globalCrawlerFrontier.markFailed(task.id, 1)
      return {
        taskId: task.id,
        url: task.url,
        classification: 'irrelevant_page',
        linksFound: 0,
        jobExtracted: false,
        executionTimeMs: Date.now() - startMs,
      }
    }

    // 2. Robots.txt Compliance Check
    if (!globalPolitenessGuard.isPathAllowed(task.url)) {
      globalCrawlerFrontier.markCompleted(task.id) // Disallowed by robots.txt, drop cleanly
      return null
    }

    // 3. Acquire Domain Concurrency Slot & Respect Politeness Delay
    if (!globalPolitenessGuard.acquireConnection(task.domain)) {
      // Domain is currently busy, release task for later round-robin
      return null
    }

    let html = ''
    try {
      await globalPolitenessGuard.waitPoliteDelay(task.domain)

      // Fetch with timeout and size check
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 6000)

      const response = await fetch(task.url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'WorkHubBot/7.0 (Employment Intelligence Indexer; +https://aiworkhub.org/bot)',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9',
        },
      })
      clearTimeout(timeoutId)

      if (!response.ok) {
        globalCrawlerFrontier.markFailed(task.id)
        this.totalErrors++
        return null
      }

      const contentType = response.headers.get('content-type') || ''
      if (!contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
        globalCrawlerFrontier.markCompleted(task.id)
        return null
      }

      const rawText = await response.text()
      html = rawText.slice(0, MAX_RESPONSE_BYTES)
    } catch (err) {
      globalCrawlerFrontier.markFailed(task.id)
      this.totalErrors++
      return null
    } finally {
      globalPolitenessGuard.releaseConnection(task.domain)
    }

    this.totalPagesCrawled++

    // 4. Classify Page Relevance
    const pageClassification = classifyPageRelevance(task.url, html)

    // 5. Expand Web Graph & Discovery Frontier
    const discoveryResult = globalDiscoveryCoordinator.processPageDiscovery(
      task.url,
      html,
      task.depth
    )

    // 6. If Job Detail, Extract Structured Requisition
    let jobExtracted = false
    let jobTitle: string | undefined

    if (pageClassification.isJobDetailCandidate) {
      const extracted = globalRequisitionExtractor.extractFromHtml(html, task.url)
      if (extracted && extracted.title && extracted.company) {
        jobExtracted = true
        jobTitle = extracted.title
        this.totalJobsExtracted++

        // Record historical yield for crawl priority boost
        globalCrawlPriority.recordVerifiedJob(task.domain)
        globalAdaptiveScheduler.recordObservation(task.domain, true)

        // Pass to Global Job Lifecycle Engine
        await globalJobLifecycle.processExtractedJob(extracted)
      }
    }

    globalCrawlerFrontier.markCompleted(task.id)

    return {
      taskId: task.id,
      url: task.url,
      classification: pageClassification.classification,
      linksFound: discoveryResult.linksExtracted,
      jobExtracted,
      jobTitle,
      executionTimeMs: Date.now() - startMs,
    }
  }

  public getTelemetry() {
    return {
      totalPagesCrawled: this.totalPagesCrawled,
      totalJobsExtracted: this.totalJobsExtracted,
      totalErrors: this.totalErrors,
      frontierStats: globalCrawlerFrontier.getStats(),
      discoveryStats: globalDiscoveryCoordinator.getStatus(),
    }
  }
}

export const globalFocusedCrawler = new FocusedCrawlerEngine()
