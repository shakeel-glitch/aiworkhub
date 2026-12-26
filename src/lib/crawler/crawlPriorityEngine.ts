/**
 * WorkHub V7 — Crawl Priority Engine
 *
 * Dynamically computes crawl priority for URLs queued in the frontier based on:
 * - Content intent keywords
 * - Historical domain yield (how many verified jobs this domain previously produced)
 * - ATS infrastructure detection
 * - Tree depth penalties
 */

import { extractRootDomain } from '../internetDiscovery/domainClassifier'

export class CrawlPriorityEngine {
  private domainYieldMap = new Map<string, number>() // domain -> verified job count

  public recordVerifiedJob(domain: string) {
    const root = extractRootDomain(domain)
    const current = this.domainYieldMap.get(root) || 0
    this.domainYieldMap.set(root, current + 1)
  }

  public computePriority(url: string, anchorText: string = '', depth: number = 0): number {
    let priority = 40
    const lowerUrl = url.toLowerCase()
    const domain = extractRootDomain(url)

    // 1. High yield domain boost
    const historicalYield = this.domainYieldMap.get(domain) || 0
    if (historicalYield > 0) {
      priority += Math.min(25, historicalYield * 5)
    }

    // 2. Direct Requisition Patterns
    if (/\/(jobs?|careers?|positions?)\/[0-9a-z_-]{4,}/i.test(lowerUrl)) {
      priority += 35
    }

    // 3. Anchor text boost
    if (/apply|open role|view requisition|job details/i.test(anchorText)) {
      priority += 20
    }

    // 4. Depth penalty
    if (depth > 2) {
      priority -= (depth - 2) * 8
    }

    return Math.max(10, Math.min(100, priority))
  }
}

export const globalCrawlPriority = new CrawlPriorityEngine()
