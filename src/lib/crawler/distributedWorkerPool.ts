/**
 * WorkHub V9 — Distributed Worker Coordination, Atomic Leases & Circuit Breaker Engine
 *
 * Coordinates concurrent discovery workers, manages domain concurrency locks,
 * prevents duplicate processing, and protects target hosts with circuit breakers.
 */

export interface CrawlLease {
  leaseId: string
  url: string
  domain: string
  workerId: string
  acquiredAt: number
  expiresAt: number
}

export interface WorkerHeartbeat {
  workerId: string
  lastHeartbeat: number
  status: 'idle' | 'busy' | 'recovering' | 'stopped'
  currentUrl?: string
  jobsProcessed: number
  consecutiveFailures: number
}

export interface DomainCircuitBreaker {
  domain: string
  state: 'closed' | 'open' | 'half-open'
  consecutiveErrors: number
  lastFailureAt: number
  cooldownUntil: number
}

export interface DeadLetterItem {
  id: string
  url: string
  domain: string
  error: string
  attempts: number
  failedAt: string
  payload?: any
}

export class DistributedWorkerPool {
  private workers = new Map<string, WorkerHeartbeat>()
  private activeLeases = new Map<string, CrawlLease>() // url -> CrawlLease
  private domainActiveCounts = new Map<string, number>() // domain -> active count
  private circuitBreakers = new Map<string, DomainCircuitBreaker>() // domain -> breaker
  private deadLetterQueue: DeadLetterItem[] = []

  // Configuration
  private readonly LEASE_DURATION_MS = 30000 // 30s lease timeout
  private readonly MAX_PER_DOMAIN_CONCURRENCY = 2
  private readonly CIRCUIT_BREAKER_THRESHOLD = 3
  private readonly CIRCUIT_BREAKER_COOLDOWN_MS = 60000 // 1 minute

  constructor(workerCount = 3) {
    for (let i = 1; i <= workerCount; i++) {
      const workerId = `worker-v9-${i}`
      this.workers.set(workerId, {
        workerId,
        lastHeartbeat: Date.now(),
        status: 'idle',
        jobsProcessed: 0,
        consecutiveFailures: 0,
      })
    }
  }

  /**
   * Updates worker heartbeat.
   */
  public heartbeat(workerId: string, status?: WorkerHeartbeat['status'], currentUrl?: string) {
    const worker = this.workers.get(workerId)
    if (worker) {
      worker.lastHeartbeat = Date.now()
      if (status) worker.status = status
      worker.currentUrl = currentUrl
    }
  }

  /**
   * Recovers dead or stalled workers (heartbeat > 45s).
   */
  public sweepStalledWorkers(): number {
    const now = Date.now()
    let recoveredCount = 0

    for (const worker of this.workers.values()) {
      if (worker.status !== 'stopped' && now - worker.lastHeartbeat > 45000) {
        worker.status = 'idle'
        worker.currentUrl = undefined
        worker.lastHeartbeat = now
        recoveredCount++
      }
    }

    // Clean up expired leases
    for (const [url, lease] of this.activeLeases.entries()) {
      if (now > lease.expiresAt) {
        this.releaseLease(url)
      }
    }

    return recoveredCount
  }

  /**
   * Attempts to acquire an atomic exclusive lease for a URL.
   * If force is true, reclaims existing in-flight lease immediately.
   */
  public acquireLease(workerId: string, url: string, domain: string, force = false): CrawlLease | null {
    const now = Date.now()

    // 1. Check if domain circuit breaker is OPEN
    const breaker = this.circuitBreakers.get(domain)
    if (breaker && breaker.state === 'open') {
      if (now > breaker.cooldownUntil || force) {
        breaker.state = 'half-open'
      } else {
        return null // Circuit is tripped, reject lease
      }
    }

    // 2. Check per-domain concurrency
    const activeForDomain = this.domainActiveCounts.get(domain) || 0
    if (!force && activeForDomain >= this.MAX_PER_DOMAIN_CONCURRENCY) {
      return null // Domain at capacity
    }

    // 3. Check existing active lease on the exact URL
    const existing = this.activeLeases.get(url)
    if (existing) {
      if (!force && now < existing.expiresAt) {
        return null // Still locked by another worker
      }
      // Expired or forced lease, reclaim
      this.releaseLease(url)
    }

    // 4. Grant exclusive lease
    const lease: CrawlLease = {
      leaseId: `lease_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      url,
      domain,
      workerId,
      acquiredAt: now,
      expiresAt: now + this.LEASE_DURATION_MS,
    }

    this.activeLeases.set(url, lease)
    this.domainActiveCounts.set(domain, (this.domainActiveCounts.get(domain) || 0) + 1)

    // Mark worker busy
    this.heartbeat(workerId, 'busy', url)

    return lease
  }

  /**
   * Releases an active lease and decrements domain concurrency.
   */
  public releaseLease(url: string, success = true) {
    const lease = this.activeLeases.get(url)
    if (!lease) return

    const domain = lease.domain
    this.activeLeases.delete(url)

    const activeCount = this.domainActiveCounts.get(domain) || 1
    if (activeCount <= 1) {
      this.domainActiveCounts.delete(domain)
    } else {
      this.domainActiveCounts.set(domain, activeCount - 1)
    }

    // Update circuit breaker
    let breaker = this.circuitBreakers.get(domain)
    if (!breaker) {
      breaker = {
        domain,
        state: 'closed',
        consecutiveErrors: 0,
        lastFailureAt: 0,
        cooldownUntil: 0,
      }
      this.circuitBreakers.set(domain, breaker)
    }

    if (success) {
      breaker.consecutiveErrors = 0
      breaker.state = 'closed'
    }

    const worker = this.workers.get(lease.workerId)
    if (worker) {
      worker.status = 'idle'
      worker.currentUrl = undefined
      if (success) worker.jobsProcessed++
    }
  }

  /**
   * Reports a crawl error for circuit breaker tracking & DLQ routing.
   */
  public reportCrawlError(url: string, domain: string, errorMsg: string, attempts = 1, payload?: any) {
    this.releaseLease(url, false)

    let breaker = this.circuitBreakers.get(domain)
    if (!breaker) {
      breaker = {
        domain,
        state: 'closed',
        consecutiveErrors: 0,
        lastFailureAt: 0,
        cooldownUntil: 0,
      }
      this.circuitBreakers.set(domain, breaker)
    }

    breaker.consecutiveErrors++
    breaker.lastFailureAt = Date.now()

    if (breaker.consecutiveErrors >= this.CIRCUIT_BREAKER_THRESHOLD) {
      breaker.state = 'open'
      breaker.cooldownUntil = Date.now() + this.CIRCUIT_BREAKER_COOLDOWN_MS
    }

    if (attempts >= 3) {
      this.deadLetterQueue.push({
        id: `dlq_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        url,
        domain,
        error: errorMsg,
        attempts,
        failedAt: new Date().toISOString(),
        payload,
      })
    }
  }

  public getTelemetry() {
    return {
      workers: Array.from(this.workers.values()),
      activeLeasesCount: this.activeLeases.size,
      circuitBreakers: Array.from(this.circuitBreakers.values()),
      dlqCount: this.deadLetterQueue.length,
      dlqItems: this.deadLetterQueue.slice(-20),
    }
  }

  public replayDLQ(): DeadLetterItem[] {
    const items = [...this.deadLetterQueue]
    this.deadLetterQueue = []
    return items
  }
}

export const globalWorkerPool = new DistributedWorkerPool(4)
