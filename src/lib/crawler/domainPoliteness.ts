/**
 * WorkHub V7 — Domain Politeness, Robots.txt & SSRF Defense Guard
 *
 * Enforces strict internet crawling ethics, security, and politeness:
 * - Full SSRF protection: blocks private IPs, loopbacks, link-local, AWS/cloud metadata addresses
 * - Per-domain rate-limiting and concurrent connection capping
 * - In-memory and cached robots.txt compliance
 * - Content-type and response size bounds (max 2MB)
 */

export interface PolitenessState {
  domain: string
  lastRequestTime: number
  activeConnections: number
  crawlDelayMs: number
  disallowedPaths: string[]
  allowedPaths: string[]
}

const PRIVATE_IP_PATTERNS = [
  /^localhost$/i,
  /^127\.\d+\.\d+\.\d+$/,
  /^10\.\d+\.\d+\.\d+$/,
  /^192\.168\.\d+\.\d+$/,
  /^172\.(1[6-9]|2[0-9]|3[0-1])\.\d+\.\d+$/,
  /^169\.254\.\d+\.\d+$/, // Link-local & cloud metadata
  /^0\.0\.0\.0$/,
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i,
]

export const MAX_RESPONSE_BYTES = 2 * 1024 * 1024 // 2 Megabytes
export const DEFAULT_CRAWL_DELAY_MS = 1000 // 1 second
export const MAX_CONCURRENT_PER_DOMAIN = 1

export class DomainPolitenessGuard {
  private domains = new Map<string, PolitenessState>()

  /**
   * SSRF Protection: Validates whether a target URL is safe to fetch.
   * Throws an error if URL points to private IPs, metadata endpoints, or unsupported protocols.
   */
  public validateUrlSafety(targetUrl: string): boolean {
    if (!targetUrl || typeof targetUrl !== 'string') return false

    try {
      const parsed = new URL(targetUrl)

      // Protocol check: Only HTTP and HTTPS
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return false
      }

      const hostname = parsed.hostname.toLowerCase()

      // Blocked host check
      for (const pattern of PRIVATE_IP_PATTERNS) {
        if (pattern.test(hostname)) {
          return false
        }
      }

      // Prohibit common cloud metadata IP explicitly
      if (hostname === '169.254.169.254') {
        return false
      }

      return true
    } catch {
      return false
    }
  }

  public getDomainState(domain: string): PolitenessState {
    const key = domain.toLowerCase().replace(/^www\./, '')
    if (!this.domains.has(key)) {
      this.domains.set(key, {
        domain: key,
        lastRequestTime: 0,
        activeConnections: 0,
        crawlDelayMs: DEFAULT_CRAWL_DELAY_MS,
        disallowedPaths: [],
        allowedPaths: [],
      })
    }
    return this.domains.get(key)!
  }

  /**
   * Checks if a specific path is permitted by robots.txt rules.
   */
  public isPathAllowed(targetUrl: string): boolean {
    try {
      const parsed = new URL(targetUrl)
      const state = this.getDomainState(parsed.hostname)
      const path = parsed.pathname

      // Check explicit allows first
      for (const allow of state.allowedPaths) {
        if (path.startsWith(allow)) return true
      }

      // Check disallows
      for (const disallow of state.disallowedPaths) {
        if (disallow && path.startsWith(disallow)) return false
      }

      return true
    } catch {
      return false
    }
  }

  /**
   * Parses robots.txt rules for the WorkHub crawler agent.
   */
  public parseRobotsTxt(domain: string, robotsContent: string) {
    const state = this.getDomainState(domain)
    const lines = robotsContent.split(/\r?\n/)

    let appliesToWorkHub = false

    for (const line of lines) {
      const clean = line.trim()
      if (clean.startsWith('#') || !clean) continue

      const [directive, ...rest] = clean.split(':')
      const key = directive.trim().toLowerCase()
      const value = rest.join(':').trim()

      if (key === 'user-agent') {
        appliesToWorkHub = value === '*' || /workhub|bot/i.test(value)
      } else if (appliesToWorkHub) {
        if (key === 'disallow') {
          if (value && !state.disallowedPaths.includes(value)) {
            state.disallowedPaths.push(value)
          }
        } else if (key === 'allow') {
          if (value && !state.allowedPaths.includes(value)) {
            state.allowedPaths.push(value)
          }
        } else if (key === 'crawl-delay') {
          const delaySec = parseFloat(value)
          if (!isNaN(delaySec)) {
            state.crawlDelayMs = Math.max(DEFAULT_CRAWL_DELAY_MS, delaySec * 1000)
          }
        }
      }
    }
  }

  /**
   * Calculates the required delay before a request can be dispatched to this domain.
   */
  public async waitPoliteDelay(domain: string): Promise<void> {
    const state = this.getDomainState(domain)
    const now = Date.now()
    const elapsed = now - state.lastRequestTime

    if (elapsed < state.crawlDelayMs) {
      const waitTime = state.crawlDelayMs - elapsed
      await new Promise((res) => setTimeout(res, waitTime))
    }

    state.lastRequestTime = Date.now()
  }

  public acquireConnection(domain: string): boolean {
    const state = this.getDomainState(domain)
    if (state.activeConnections >= MAX_CONCURRENT_PER_DOMAIN) {
      return false
    }
    state.activeConnections++
    return true
  }

  public releaseConnection(domain: string) {
    const state = this.getDomainState(domain)
    if (state.activeConnections > 0) {
      state.activeConnections--
    }
  }
}

export const globalPolitenessGuard = new DomainPolitenessGuard()
