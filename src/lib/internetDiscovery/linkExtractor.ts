/**
 * WorkHub V7 — Link Extractor & Sitemap Parser
 *
 * Extracts and canonicalizes links from HTML pages, XML/Text Sitemaps,
 * and robots.txt files. Filters out non-HTML static assets and analyzes
 * anchor texts for employment intent.
 */

import { normalizeCanonicalUrl } from '../intelligence/deduplication'

export interface DiscoveredLink {
  url: string
  normalizedUrl: string
  anchorText: string
  isInternal: boolean
  isCareerHint: boolean
  depth: number
  sourceUrl: string
}

const STATIC_ASSET_REGEX = /\.(png|jpg|jpeg|gif|webp|svg|ico|css|js|woff|woff2|ttf|eot|pdf|zip|tar|gz|mp4|mp3|avi|mov|dmg|exe)$/i

const CAREER_KEYWORDS_REGEX = /(careers?|jobs?|openings?|vacanc(?:y|ies)|opportunities|join[-_ ]?(?:us|our[-_ ]?team)|work[-_ ]?with[-_ ]?us|hiring|positions?|apply|talent)/i

/**
 * Resolves a potentially relative URL against a base URL.
 */
export function resolveUrl(href: string, baseUrl: string): string | null {
  if (!href || typeof href !== 'string') return null
  const trimmed = href.trim()

  if (
    trimmed.startsWith('javascript:') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('data:')
  ) {
    return null
  }

  try {
    const resolved = new URL(trimmed, baseUrl)
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
      return null
    }

    // Filter static binary assets
    if (STATIC_ASSET_REGEX.test(resolved.pathname)) {
      return null
    }

    return resolved.toString()
  } catch {
    return null
  }
}

/**
 * Parses raw HTML and extracts candidate links with anchor context.
 */
export function extractLinksFromHtml(html: string, baseUrl: string, currentDepth: number = 0): DiscoveredLink[] {
  if (!html || typeof html !== 'string') return []

  const links: DiscoveredLink[] = []
  const seenUrls = new Set<string>()

  let baseHost = ''
  try {
    baseHost = new URL(baseUrl).hostname.toLowerCase().replace(/^www\./, '')
  } catch {}

  // Regex for anchor tags: <a ... href="..." ...>anchor text</a>
  const anchorRegex = /<a\s+(?:[^>]*?\s+)?href=(["'])(.*?)\1[^>]*>(.*?)<\/a>/gis

  let match: RegExpExecArray | null
  while ((match = anchorRegex.exec(html)) !== null) {
    const rawHref = match[2]
    const rawAnchor = match[3].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

    const resolved = resolveUrl(rawHref, baseUrl)
    if (!resolved) continue

    const normalized = normalizeCanonicalUrl(resolved)
    if (seenUrls.has(normalized)) continue
    seenUrls.add(normalized)

    let isInternal = false
    try {
      const linkHost = new URL(resolved).hostname.toLowerCase().replace(/^www\./, '')
      isInternal = linkHost === baseHost || linkHost.endsWith(`.${baseHost}`)
    } catch {}

    const isCareerHint =
      CAREER_KEYWORDS_REGEX.test(resolved) || CAREER_KEYWORDS_REGEX.test(rawAnchor)

    links.push({
      url: resolved,
      normalizedUrl: normalized,
      anchorText: rawAnchor,
      isInternal,
      isCareerHint,
      depth: currentDepth + 1,
      sourceUrl: baseUrl,
    })
  }

  return links
}

/**
 * Parses XML sitemaps to extract URL locations and nested sitemaps.
 */
export function extractLinksFromSitemap(xml: string, _sitemapUrl?: string): { urls: string[]; nestedSitemaps: string[] } {
  const urls: string[] = []
  const nestedSitemaps: string[] = []

  if (!xml || typeof xml !== 'string') return { urls, nestedSitemaps }

  // Extract <loc> tags
  const locRegex = /<loc>(https?:\/\/[^<]+)<\/loc>/gi
  let match: RegExpExecArray | null

  const isIndex = xml.includes('<sitemapindex')

  while ((match = locRegex.exec(xml)) !== null) {
    const locUrl = match[1].trim()
    if (isIndex || locUrl.endsWith('.xml') || locUrl.includes('sitemap')) {
      nestedSitemaps.push(locUrl)
    } else {
      urls.push(locUrl)
    }
  }

  return { urls, nestedSitemaps }
}

/**
 * Extracts declared Sitemap URLs from robots.txt content.
 */
export function extractSitemapsFromRobotsTxt(robotsTxt: string): string[] {
  const sitemaps: string[] = []
  if (!robotsTxt) return sitemaps

  const lines = robotsTxt.split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (trimmed.toLowerCase().startsWith('sitemap:')) {
      const parts = trimmed.split(':')
      const sitemapUrl = parts.slice(1).join(':').trim()
      if (sitemapUrl.startsWith('http')) {
        sitemaps.push(sitemapUrl)
      }
    }
  }

  return sitemaps
}
