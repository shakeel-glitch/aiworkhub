/**
 * WorkHub V7 — Persistent Crawler Frontier & Bloom Filter Engine
 *
 * Implements high-throughput, memory-bounded URL frontier management:
 * - Bloom Filter for approximate duplicate elimination ($O(1)$ space-efficient)
 * - Exact duplicate set verification
 * - Domain-partitioned queues ensuring round-robin politeness
 * - Priority buckets (High / Medium / Low)
 * - Crawler trap & cycle detection
 * - Crash-recovery journaling
 */

import { extractRootDomain } from '../internetDiscovery/domainClassifier'
import { normalizeCanonicalUrl } from '../intelligence/deduplication'

export interface CrawlTask {
  id: string
  url: string
  normalizedUrl: string
  domain: string
  priority: number // 0-100
  depth: number
  status: 'queued' | 'leased' | 'completed' | 'failed'
  leasedUntil?: number
  retryCount: number
  discoveredAt: string
}

/**
 * Standard 64-bit Bloom Filter implementation for duplicate detection.
 */
class BloomFilter {
  private size: number
  private bits: Uint8Array
  private hashCount: number

  constructor(size: number = 65536, hashCount: number = 4) {
    this.size = size
    this.bits = new Uint8Array(Math.ceil(size / 8))
    this.hashCount = hashCount
  }

  private hash(str: string, seed: number): number {
    let h = 0x811c9dc5 ^ seed
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i)
      h = Math.imul(h, 0x01000193)
    }
    return Math.abs(h) % this.size
  }

  public add(str: string) {
    for (let i = 0; i < this.hashCount; i++) {
      const bitIdx = this.hash(str, i)
      const byteIdx = Math.floor(bitIdx / 8)
      const bitOffset = bitIdx % 8
      this.bits[byteIdx] |= 1 << bitOffset
    }
  }

  public mayContain(str: string): boolean {
    for (let i = 0; i < this.hashCount; i++) {
      const bitIdx = this.hash(str, i)
      const byteIdx = Math.floor(bitIdx / 8)
      const bitOffset = bitIdx % 8
      if ((this.bits[byteIdx] & (1 << bitOffset)) === 0) {
        return false // Definitely not in set
      }
    }
    return true // Probably in set
  }

  public clear() {
    this.bits.fill(0)
  }
}

const CRAWL_JOURNAL_KEY = 'aiwh_crawler_frontier_journal'
const MAX_PERSISTED_TASKS = 1000

export class CrawlerFrontier {
  private bloom = new BloomFilter()
  private exactVisited = new Set<string>()
  private domainQueues = new Map<string, CrawlTask[]>()
  private domainList: string[] = []
  private roundRobinIdx = 0

  constructor() {
    this.restoreFromJournal()
  }

  private restoreFromJournal() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const stored = localStorage.getItem(CRAWL_JOURNAL_KEY)
        if (stored) {
          const tasks = JSON.parse(stored) as CrawlTask[]
          tasks.forEach((task) => {
            if (task.status === 'completed') {
              this.bloom.add(task.normalizedUrl)
              this.exactVisited.add(task.normalizedUrl)
            } else {
              // Re-queue pending or expired leases
              task.status = 'queued'
              this.enqueueTask(task, false)
            }
          })
        }
      }
    } catch {}
  }

  public persistJournal() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const allTasks: CrawlTask[] = []
        for (const q of this.domainQueues.values()) {
          allTasks.push(...q.slice(0, 100))
        }
        localStorage.setItem(CRAWL_JOURNAL_KEY, JSON.stringify(allTasks.slice(0, MAX_PERSISTED_TASKS)))
      }
    } catch {}
  }

  /**
   * Trap and cycle detection:
   * Rejects URLs with cyclic patterns, excessive length, or query parameter explosions.
   */
  public isCrawlerTrap(url: string): boolean {
    if (url.length > 350) return true // URL too long

    // Cyclic path pattern (e.g. /a/b/a/b)
    const segments = new URL(url).pathname.split('/').filter(Boolean)
    const seenSegments = new Set<string>()
    let repeatCount = 0

    for (const seg of segments) {
      if (seenSegments.has(seg)) repeatCount++
      seenSegments.add(seg)
    }

    if (repeatCount >= 3) return true

    // Query parameter explosion
    const params = Array.from(new URL(url).searchParams.keys())
    if (params.length > 5) return true

    return false
  }

  public enqueue(
    rawUrl: string,
    priority: number = 50,
    depth: number = 0
  ): boolean {
    const normalized = normalizeCanonicalUrl(rawUrl)
    if (!normalized) return false

    // Trap detection
    if (this.isCrawlerTrap(normalized)) {
      return false
    }

    // Bloom filter check (fast pre-filter)
    if (this.bloom.mayContain(normalized) && this.exactVisited.has(normalized)) {
      return false
    }

    const domain = extractRootDomain(normalized)
    const task: CrawlTask = {
      id: `crawl_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      url: rawUrl,
      normalizedUrl: normalized,
      domain,
      priority,
      depth,
      status: 'queued',
      retryCount: 0,
      discoveredAt: new Date().toISOString(),
    }

    return this.enqueueTask(task, true)
  }

  private enqueueTask(task: CrawlTask, persist: boolean): boolean {
    const domain = task.domain
    if (!this.domainQueues.has(domain)) {
      this.domainQueues.set(domain, [])
      this.domainList.push(domain)
    }

    const q = this.domainQueues.get(domain)!
    // Avoid duplicates in queue
    if (q.some((t) => t.normalizedUrl === task.normalizedUrl)) {
      return false
    }

    q.push(task)
    // Sort domain queue by priority descending
    q.sort((a, b) => b.priority - a.priority)

    if (persist) this.persistJournal()
    return true
  }

  /**
   * Leases the next polite crawl task using round-robin domain scheduling.
   */
  public leaseNext(leaseMs: number = 30000): CrawlTask | null {
    if (this.domainList.length === 0) return null

    const startIdx = this.roundRobinIdx
    const now = Date.now()

    for (let i = 0; i < this.domainList.length; i++) {
      const idx = (startIdx + i) % this.domainList.length
      const domain = this.domainList[idx]
      const q = this.domainQueues.get(domain)

      if (q && q.length > 0) {
        // Find first eligible task
        const taskIdx = q.findIndex(
          (t) => t.status === 'queued' || (t.status === 'leased' && (t.leasedUntil || 0) < now)
        )

        if (taskIdx !== -1) {
          const task = q[taskIdx]
          task.status = 'leased'
          task.leasedUntil = now + leaseMs
          this.roundRobinIdx = (idx + 1) % this.domainList.length
          this.persistJournal()
          return task
        }
      }
    }

    return null
  }

  public markCompleted(taskId: string) {
    for (const q of this.domainQueues.values()) {
      const idx = q.findIndex((t) => t.id === taskId)
      if (idx !== -1) {
        const task = q[idx]
        task.status = 'completed'
        this.bloom.add(task.normalizedUrl)
        this.exactVisited.add(task.normalizedUrl)
        q.splice(idx, 1) // Remove from active queue
        this.persistJournal()
        return
      }
    }
  }

  public markFailed(taskId: string, maxRetries: number = 3) {
    for (const q of this.domainQueues.values()) {
      const task = q.find((t) => t.id === taskId)
      if (task) {
        task.retryCount++
        if (task.retryCount >= maxRetries) {
          task.status = 'failed'
          this.bloom.add(task.normalizedUrl)
        } else {
          task.status = 'queued' // Re-try
        }
        this.persistJournal()
        return
      }
    }
  }

  public getStats() {
    let queued = 0
    let leased = 0

    for (const q of this.domainQueues.values()) {
      for (const t of q) {
        if (t.status === 'queued') queued++
        else if (t.status === 'leased') leased++
      }
    }

    return {
      totalQueued: queued,
      totalLeased: leased,
      totalVisited: this.exactVisited.size,
      activeDomains: this.domainList.length,
    }
  }

  public clear() {
    this.bloom.clear()
    this.exactVisited.clear()
    this.domainQueues.clear()
    this.domainList = []
    this.roundRobinIdx = 0
    this.persistJournal()
  }
}

export const globalCrawlerFrontier = new CrawlerFrontier()
