/**
 * WorkHub V7 — Page Relevance Classifier
 *
 * Classifies crawled web pages into 8 distinct functional types:
 * - company_website
 * - career_homepage
 * - job_listing_page
 * - individual_job_detail
 * - recruitment_portal
 * - application_form
 * - irrelevant_page
 * - unknown_page
 *
 * Employs deterministic multi-signal heuristics with zero external API calls.
 */

export type PageRelevanceClass =
  | 'company_website'
  | 'career_homepage'
  | 'job_listing_page'
  | 'individual_job_detail'
  | 'recruitment_portal'
  | 'application_form'
  | 'irrelevant_page'
  | 'unknown_page'

export interface PageClassificationResult {
  url: string
  classification: PageRelevanceClass
  confidence: number
  signals: string[]
  isJobDetailCandidate: boolean
}

const IRRELEVANT_PATH_REGEX = /\/(privacy[-_]?policy|terms[-_]?(?:of[-_]?service|and[-_]?conditions)|cookie[-_]?policy|investor[-_]?relations|press[-_]?release|blog|news|cart|checkout|shop|product|pricing)\b/i

const REQUISITION_SLUG_REGEX = /\/(jobs?|careers?|positions?|openings?)\/([0-9]{4,10}|[0-9a-f]{8}-[0-9a-f]{4}|[a-z0-9_-]+-[0-9]{4,})/i

export function classifyPageRelevance(url: string, html: string = ''): PageClassificationResult {
  const signals: string[] = []
  const lowerUrl = url.toLowerCase()

  // 1. Irrelevant Section Check
  if (IRRELEVANT_PATH_REGEX.test(lowerUrl)) {
    return {
      url,
      classification: 'irrelevant_page',
      confidence: 0.95,
      signals: ['URL path matches known non-job directory pattern (legal/blog/shop)'],
      isJobDetailCandidate: false,
    }
  }

  // 2. Individual Job Detail Check (Highest Value Signal)
  let detailConfidence = 0

  // Signal 2A: JSON-LD Schema.org/JobPosting
  if (/"@type"\s*:\s*"JobPosting"/i.test(html)) {
    detailConfidence += 0.55
    signals.push('Contains schema.org/JobPosting structured data')
  }

  // Signal 2B: URL matches explicit job requisition pattern (e.g. /jobs/123456 or /careers/senior-engineer-4521)
  if (REQUISITION_SLUG_REGEX.test(lowerUrl) || /[?&](gh_jid|job_id)=/i.test(lowerUrl)) {
    detailConfidence += 0.35
    signals.push('URL path contains unique requisition ID / slug pattern')
  }

  // Signal 2C: Form submit CTA
  if (/<button[^>]*>[\s\S]*?(apply\s+now|apply\s+for\s+job|submit\s+application)[\s\S]*?<\/button>/i.test(html) ||
      /<a[^>]*href=[^>]*apply[^>]*>[\s\S]*?(apply\s+now|apply\s+online)[\s\S]*?<\/a>/i.test(html)) {
    detailConfidence += 0.25
    signals.push('Page contains prominent "Apply Now" application CTA')
  }

  // Signal 2D: Job Specification headers
  if (/(responsibilities|qualifications|what\s+you'll\s+do|minimum\s+requirements|benefits|compensation)/i.test(html)) {
    detailConfidence += 0.2
    signals.push('Contains job specification section headers (responsibilities/qualifications)')
  }

  if (detailConfidence >= 0.6) {
    return {
      url,
      classification: 'individual_job_detail',
      confidence: Math.min(0.99, detailConfidence),
      signals,
      isJobDetailCandidate: true,
    }
  }

  // 3. Application Form Check
  if (/<form[^>]*>[\s\S]*?<input[^>]+type=["']file["'][\s\S]*?(resume|cv)[\s\S]*?<\/form>/i.test(html)) {
    return {
      url,
      classification: 'application_form',
      confidence: 0.9,
      signals: ['Contains resume/CV file upload application form'],
      isJobDetailCandidate: true,
    }
  }

  // 4. Job Listing / Directory Page Check
  const listingKeywordMatches = (html.match(/view\s+job|read\s+more|apply\s+now|full[-_ ]?time|remote/gi) || []).length
  if (
    (/\/(careers?|jobs?|openings?)\/?(\?.*)?$/i.test(lowerUrl) || lowerUrl.includes('/search/jobs')) &&
    listingKeywordMatches >= 4
  ) {
    return {
      url,
      classification: 'job_listing_page',
      confidence: 0.85,
      signals: [`Contains multiple job card signatures (count: ${listingKeywordMatches}) and listing path`],
      isJobDetailCandidate: false,
    }
  }

  // 5. Career Homepage Check
  if (
    lowerUrl.endsWith('/careers') ||
    lowerUrl.endsWith('/careers/') ||
    lowerUrl.endsWith('/jobs') ||
    lowerUrl.endsWith('/jobs/') ||
    lowerUrl.includes('careers.') ||
    lowerUrl.includes('jobs.')
  ) {
    return {
      url,
      classification: 'career_homepage',
      confidence: 0.8,
      signals: ['URL indicates root career portal / hiring hub'],
      isJobDetailCandidate: false,
    }
  }

  // 6. Recruitment Portal Check
  if (/contributor|onboarding|freelancer|annotator|intake/i.test(lowerUrl) && /sign\s*in|register|apply/i.test(html)) {
    return {
      url,
      classification: 'recruitment_portal',
      confidence: 0.75,
      signals: ['Matches contributor intake / evaluation platform'],
      isJobDetailCandidate: false,
    }
  }

  // 7. Company Website Default
  if (/about\s+us|contact|company|services|products/i.test(html)) {
    return {
      url,
      classification: 'company_website',
      confidence: 0.7,
      signals: ['Corporate homepage or informational company page'],
      isJobDetailCandidate: false,
    }
  }

  // 8. Unknown Page Fallback
  return {
    url,
    classification: 'unknown_page',
    confidence: 0.3,
    signals: ['Unclassified content'],
    isJobDetailCandidate: false,
  }
}
