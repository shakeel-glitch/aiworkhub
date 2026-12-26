/**
 * WorkHub V7 — Autonomous Discovery Coordinator
 *
 * Coordinates continuous internet-wide domain discovery, web graph expansion,
 * and seed management.
 */

import { globalWebGraph } from './webGraphEngine'
import { classifyDomain, extractRootDomain } from './domainClassifier'
import { extractLinksFromHtml } from './linkExtractor'
import { scoreDiscoveredLink } from './discoveryScorer'
import { globalDiscoveryFrontier } from './discoveryFrontier'
import { globalAtsDiscovery } from './atsDiscoveryEngine'

export const VERIFIED_SEED_DOMAINS = [
  'https://www.telusinternational.com/careers',
  'https://outlier.ai/careers',
  'https://www.alignerr.com',
  'https://crowdgen.com',
  'https://jobs.oneforma.com',
  'https://www.transperfect.com/dataforce',
  'https://scale.com/careers',
  'https://www.turing.com/jobs',
  'https://invisible.co/careers',
  'https://sarvam.ai',
]

export class DiscoveryCoordinator {
  private initialized = false

  public initSeeds(customSeeds: string[] = []) {
    if (this.initialized) return

    const allSeeds = [...VERIFIED_SEED_DOMAINS, ...customSeeds]
    for (const seedUrl of allSeeds) {
      const domain = extractRootDomain(seedUrl)
      const domClass = classifyDomain(domain)

      // Add to Web Graph
      globalWebGraph.addNode(domain, 'domain', seedUrl, domain, domain, {
        isSeed: true,
        classification: domClass.classification,
      })

      // Add career page node
      const careerNodeId = `${domain}::career_page`
      globalWebGraph.addNode(careerNodeId, 'career_page', seedUrl, domain, 'Seed Career Portal')
      globalWebGraph.addEdge(domain, careerNodeId, 'HOSTS')

      // Queue into Discovery Frontier with top score
      globalDiscoveryFrontier.enqueue({
        url: seedUrl,
        normalizedUrl: seedUrl,
        anchorText: 'Seed Career Portal',
        isInternal: true,
        isCareerHint: true,
        depth: 0,
        sourceUrl: 'system://seeds',
        score: 95,
        reasons: ['Verified Seed Domain'],
      })
    }

    this.initialized = true
  }

  /**
   * Processes a fetched page to extract links, expand the web graph, and queue high-priority discoveries.
   */
  public processPageDiscovery(
    pageUrl: string,
    html: string,
    currentDepth: number = 0
  ): {
    linksExtracted: number
    careerLinksQueued: number
    atsDetected?: string
  } {
    const domain = extractRootDomain(pageUrl)
    const pageNodeId = `${domain}::${pageUrl}`

    // 1. Detect ATS infrastructure
    const atsResult = globalAtsDiscovery.detectAts(pageUrl, html)
    const pageType = atsResult.isKnownAts ? 'job_listing' : 'website'

    // Add/Update node in Web Graph
    globalWebGraph.addNode(pageNodeId, pageType, pageUrl, domain, undefined, {
      atsName: atsResult.atsName,
      atsConfidence: atsResult.confidence,
    })
    globalWebGraph.addEdge(domain, pageNodeId, 'HOSTS')

    // 2. Extract outbound links
    const extractedLinks = extractLinksFromHtml(html, pageUrl, currentDepth)
    let careerLinksQueued = 0

    // 3. Score and Queue
    for (const link of extractedLinks) {
      const targetDomain = extractRootDomain(link.url)
      const domClass = classifyDomain(targetDomain)

      if (domClass.classification === 'blocked') continue

      // Add target domain to Web Graph if new
      globalWebGraph.addNode(targetDomain, 'domain', link.url, targetDomain)
      globalWebGraph.addEdge(pageNodeId, targetDomain, 'LINKS_TO', link.anchorText)

      // Score relevance
      const scored = scoreDiscoveredLink(link, 1.0)

      // Enqueue if relevance meets threshold (>= 35) or explicit career hint
      if (scored.score >= 35 || scored.isCareerHint) {
        const queued = globalDiscoveryFrontier.enqueue(scored)
        if (queued) careerLinksQueued++
      }
    }

    return {
      linksExtracted: extractedLinks.length,
      careerLinksQueued,
      atsDetected: atsResult.atsName,
    }
  }

  public getStatus() {
    return {
      initialized: this.initialized,
      graphStats: globalWebGraph.getStats(),
      frontierSize: globalDiscoveryFrontier.size(),
      unknownAtsCount: globalAtsDiscovery.getUnknownAtsQueue().length,
    }
  }
}

export const globalDiscoveryCoordinator = new DiscoveryCoordinator()
