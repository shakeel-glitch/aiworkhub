/**
 * WorkHub V7 — Discovery Scorer
 *
 * Computes career relevance priority scores (0 to 100) for discovered links
 * to guide the focused crawler towards job listings and requisitions first.
 */

import type { DiscoveredLink } from './linkExtractor'
import { classifyDomain } from './domainClassifier'

const HIGH_INTENT_PATH_REGEX = /\/(careers?|jobs?|openings?|opportunities|positions?|apply|vacanc(?:y|ies)|posting|role)\b/i
const REQUISITION_ID_REGEX = /[\/-]([0-9]{4,10}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4})\b/i
const ATS_PARAM_REGEX = /[?&](gh_jid|job_id|requisition_id|lever-origin|req_id)=/i

export interface ScoredLink extends DiscoveredLink {
  score: number
  reasons: string[]
}

export function scoreDiscoveredLink(link: DiscoveredLink, domainAuthority: number = 1.0): ScoredLink {
  let score = 20 // baseline score
  const reasons: string[] = []

  const url = link.url.toLowerCase()
  const anchor = link.anchorText.toLowerCase()

  // 1. High Intent Path Regex
  if (HIGH_INTENT_PATH_REGEX.test(url)) {
    score += 35
    reasons.push('URL path contains explicit employment keywords')
  }

  // 2. Requisition ID or Param in URL (Indicates individual job detail!)
  if (REQUISITION_ID_REGEX.test(url) || ATS_PARAM_REGEX.test(url)) {
    score += 30
    reasons.push('URL contains requisition ID or ATS posting parameter')
  }

  // 3. Anchor Text Relevance
  if (link.isCareerHint || /join|apply|work with|open role|view job|hiring/i.test(anchor)) {
    score += 25
    reasons.push(`Anchor text indicates hiring intent: "${link.anchorText.slice(0, 30)}"`)
  }

  // 4. Domain Classification
  const domClass = classifyDomain(link.url)
  if (domClass.classification === 'ats_provider') {
    score += 30
    reasons.push(`Target is hosted on verified ATS infrastructure (${domClass.knownAtsName || 'ATS'})`)
  }

  if (link.url.includes('careers.') || link.url.includes('jobs.')) {
    score += 20
    reasons.push('Subdomain is specialized for careers/jobs')
  }

  // 5. Authority Multiplier
  if (domainAuthority > 1.2) {
    score += Math.min(15, Math.round(domainAuthority * 5))
    reasons.push(`Boosted by source domain authority (${domainAuthority.toFixed(2)})`)
  }

  // 6. Path Depth Penalties (avoids crawling deep pagination or forum traps)
  if (link.depth > 3) {
    score -= (link.depth - 3) * 5
    reasons.push(`Penalized for crawl depth (${link.depth})`)
  }

  // 7. Query Parameter Bloat Penalty
  try {
    const u = new URL(link.url)
    const paramCount = Array.from(u.searchParams.keys()).length
    if (paramCount > 4) {
      score -= 15
      reasons.push(`Penalized for parameter bloat (${paramCount} parameters)`)
    }
  } catch {}

  const finalScore = Math.max(0, Math.min(100, score))

  return {
    ...link,
    score: finalScore,
    reasons,
  }
}
