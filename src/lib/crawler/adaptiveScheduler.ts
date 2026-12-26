/**
 * WorkHub V7 — Adaptive Revisit Scheduler
 *
 * Automatically learns update velocity for discovered career domains and
 * adjusts revisit frequency between 12 hours (rapid change) to 14 days (static).
 */

import { extractRootDomain } from '../internetDiscovery/domainClassifier'

export interface DomainSchedule {
  domain: string
  lastCrawledAt: number
  observedChanges: number
  totalChecks: number
  revisitIntervalMs: number
}

const MIN_INTERVAL_MS = 12 * 60 * 60 * 1000 // 12 hours
const MAX_INTERVAL_MS = 14 * 24 * 60 * 60 * 1000 // 14 days
const DEFAULT_INTERVAL_MS = 24 * 60 * 60 * 1000 // 24 hours

export class AdaptiveScheduler {
  private schedules = new Map<string, DomainSchedule>()

  public getSchedule(domain: string): DomainSchedule {
    const root = extractRootDomain(domain)
    if (!this.schedules.has(root)) {
      this.schedules.set(root, {
        domain: root,
        lastCrawledAt: 0,
        observedChanges: 0,
        totalChecks: 0,
        revisitIntervalMs: DEFAULT_INTERVAL_MS,
      })
    }
    return this.schedules.get(root)!
  }

  /**
   * Records a crawl observation: whether new jobs or modifications were detected.
   */
  public recordObservation(domain: string, hasChanges: boolean) {
    const sched = this.getSchedule(domain)
    sched.totalChecks++
    sched.lastCrawledAt = Date.now()

    if (hasChanges) {
      sched.observedChanges++
      // Accelerate revisit schedule (shorten interval by 30%)
      sched.revisitIntervalMs = Math.max(MIN_INTERVAL_MS, Math.round(sched.revisitIntervalMs * 0.7))
    } else {
      // Back off revisit schedule (lengthen interval by 20%)
      sched.revisitIntervalMs = Math.min(MAX_INTERVAL_MS, Math.round(sched.revisitIntervalMs * 1.2))
    }
  }

  public shouldRevisit(domain: string): boolean {
    const sched = this.getSchedule(domain)
    if (sched.lastCrawledAt === 0) return true
    return Date.now() - sched.lastCrawledAt >= sched.revisitIntervalMs
  }
}

export const globalAdaptiveScheduler = new AdaptiveScheduler()
