/**
 * WorkHub V7 — Autonomous Discovery Frontier
 *
 * Implements a prioritized, persistent frontier queue for internet-scale
 * domain and career site discovery.
 */

import type { ScoredLink } from './discoveryScorer'
import { extractRootDomain } from './domainClassifier'

export interface FrontierItem {
  id: string
  url: string
  domain: string
  score: number
  depth: number
  status: 'pending' | 'leased' | 'visited' | 'failed'
  leasedUntil?: number
  retryCount: number
  discoveredAt: string
  reasons: string[]
}

const FRONTIER_STORAGE_KEY = 'aiwh_discovery_frontier'
const MAX_PERSISTED_ITEMS = 500

export class DiscoveryFrontier {
  private queue: FrontierItem[] = []
  private visitedUrls = new Set<string>()

  constructor() {
    this.restoreFromStorage()
  }

  private restoreFromStorage() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = localStorage.getItem(FRONTIER_STORAGE_KEY)
        if (raw) {
          const parsed = JSON.parse(raw) as FrontierItem[]
          this.queue = parsed.slice(0, MAX_PERSISTED_ITEMS)
          this.queue.forEach((item) => {
            if (item.status === 'visited') this.visitedUrls.add(item.url)
            // Reset expired leases on startup
            if (item.status === 'leased') item.status = 'pending'
          })
        }
      }
    } catch {}
  }

  private persist() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(FRONTIER_STORAGE_KEY, JSON.stringify(this.queue.slice(0, MAX_PERSISTED_ITEMS)))
      }
    } catch {}
  }

  public enqueue(link: ScoredLink): boolean {
    if (this.visitedUrls.has(link.normalizedUrl)) {
      return false
    }

    // Check if already in queue
    const existing = this.queue.find((item) => item.url === link.normalizedUrl)
    if (existing) {
      // Upgrade score if newly discovered link has a higher score
      if (link.score > existing.score) {
        existing.score = link.score
        existing.reasons = Array.from(new Set([...existing.reasons, ...link.reasons]))
        this.persist()
      }
      return false
    }

    const domain = extractRootDomain(link.url)
    const item: FrontierItem = {
      id: `front_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      url: link.normalizedUrl,
      domain,
      score: link.score,
      depth: link.depth,
      status: 'pending',
      retryCount: 0,
      discoveredAt: new Date().toISOString(),
      reasons: link.reasons,
    }

    this.queue.push(item)
    // Sort descending by score
    this.queue.sort((a, b) => b.score - a.score)
    this.persist()
    return true
  }

  /**
   * Leases the highest-priority pending item for a given lease duration.
   */
  public leaseNext(leaseDurationMs: number = 30000): FrontierItem | null {
    const now = Date.now()

    // Find first pending item, or item whose lease expired
    const candidate = this.queue.find(
      (item) => item.status === 'pending' || (item.status === 'leased' && (item.leasedUntil || 0) < now)
    )

    if (!candidate) return null

    candidate.status = 'leased'
    candidate.leasedUntil = now + leaseDurationMs
    this.persist()
    return candidate
  }

  public markVisited(itemId: string) {
    const item = this.queue.find((i) => i.id === itemId)
    if (item) {
      item.status = 'visited'
      this.visitedUrls.add(item.url)
      this.persist()
    }
  }

  public markFailed(itemId: string, maxRetries: number = 3) {
    const item = this.queue.find((i) => i.id === itemId)
    if (item) {
      item.retryCount++
      if (item.retryCount >= maxRetries) {
        item.status = 'failed'
      } else {
        item.status = 'pending' // Requeue
      }
      this.persist()
    }
  }

  public size(): { pending: number; leased: number; visited: number; failed: number } {
    let pending = 0
    let leased = 0
    let visited = 0
    let failed = 0

    for (const item of this.queue) {
      if (item.status === 'pending') pending++
      else if (item.status === 'leased') leased++
      else if (item.status === 'visited') visited++
      else if (item.status === 'failed') failed++
    }

    return { pending, leased, visited, failed }
  }

  public getQueue(limit: number = 50): FrontierItem[] {
    return this.queue.slice(0, limit)
  }

  public clear() {
    this.queue = []
    this.visitedUrls.clear()
    this.persist()
  }
}

export const globalDiscoveryFrontier = new DiscoveryFrontier()
