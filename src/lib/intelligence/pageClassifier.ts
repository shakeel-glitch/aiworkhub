/**
 * WorkHub V11 — Deterministic 10-State Page Classification Engine
 *
 * Prevents company marketing splash pages, expert-network signups,
 * and generic career portals from being ingested as individual vacancies.
 * Strictly requires multi-signal evidence before permitting job ingestion.
 */

export type PageClassificationState =
  | 'INDIVIDUAL_JOB'
  | 'ATS_JOB_DETAIL'
  | 'JOB_LISTING_INDEX'
  | 'CAREER_LANDING_PAGE'
  | 'COMPANY_HOME_PAGE'
  | 'EXPERT_NETWORK_SIGNUP'
  | 'RECRUITMENT_MARKETING_PAGE'
  | 'APPLICATION_FORM'
  | 'EXPIRED_JOB'
  | 'UNKNOWN'

export interface ClassificationSignal {
  name: string
  strength: number // 0.0 to 1.0
  isNegativeForIndividualJob?: boolean
  description: string
}

export interface PageClassificationResult {
  state: PageClassificationState
  isIngestibleAsJob: boolean
  confidence: number
  signals: ClassificationSignal[]
  detectedTitle?: string
  detectedEmployer?: string
  detectedRequisitionId?: string
  quarantineReason?: string
}

// Negative promotional/marketing phrases that indicate a general career portal or expert network
const MARKETING_PHRASES = [
  'accelerate your career with ai',
  'accelerate your career',
  'work remotely with global teams',
  'join our expert network',
  'join expert network',
  'join our talent community',
  'join our talent pool',
  'join the network',
  'become a contributor',
  'sign up as a freelancer',
  'earn money on your schedule',
  'explore our open positions',
  'view all open roles',
  'browse opportunities',
  'search open positions',
  'why work with us',
  'our perks & benefits',
  'our culture and values',
  'life at company',
]

// Specific duty/qualification section headings typical of genuine individual job posts
const JOB_DETAIL_HEADINGS = [
  'responsibilities',
  'key responsibilities',
  'duties and responsibilities',
  'what you will do',
  'what you will be doing',
  'requirements',
  'minimum qualifications',
  'preferred qualifications',
  'skills required',
  'about the role',
  'role overview',
  'who you are',
  'compensation and benefits',
]

export class PageClassifierEngine {
  /**
   * Classifies a web page into one of 10 discrete states based on URL, HTML, and metadata.
   */
  public classify(url: string, html = '', title = ''): PageClassificationResult {
    const signals: ClassificationSignal[] = []
    const lowUrl = url.toLowerCase()
    const lowHtml = html.toLowerCase()
    const lowTitle = (title || '').toLowerCase()

    // 1. Check for Expired / Inactive Job signals (HTTP 404, 410, or closed notices)
    if (
      lowHtml.includes('this job has expired') ||
      lowHtml.includes('no longer accepting applications') ||
      lowHtml.includes('this position has been filled') ||
      lowHtml.includes('job opening closed')
    ) {
      signals.push({
        name: 'expired_notice',
        strength: 0.99,
        isNegativeForIndividualJob: true,
        description: 'Explicit text indicating job requisition is closed or expired',
      })
      return {
        state: 'EXPIRED_JOB',
        isIngestibleAsJob: false,
        confidence: 0.98,
        signals,
        quarantineReason: 'Job posting is confirmed closed or expired',
      }
    }

    // 2. Check for Root Company Home Page
    try {
      const parsedUrl = new URL(url)
      const path = parsedUrl.pathname.replace(/\/+$/, '')
      if (!path || path === '/' || path === '/index.html' || path === '/home') {
        signals.push({
          name: 'root_domain_path',
          strength: 0.95,
          isNegativeForIndividualJob: true,
          description: 'URL resolves to bare root domain or home page',
        })
        return {
          state: 'COMPANY_HOME_PAGE',
          isIngestibleAsJob: false,
          confidence: 0.95,
          signals,
          quarantineReason: 'Bare corporate home page cannot become an individual vacancy',
        }
      }
    } catch {}

    // 3. Check for Expert Network / Freelancer Community Sign-up
    const hasExpertNetworkPromo = MARKETING_PHRASES.some(
      (phrase) => lowTitle.includes(phrase) || lowHtml.includes(phrase)
    )

    if (
      (lowUrl.includes('/opportunities') || lowUrl.includes('/community') || lowUrl.includes('/network') || lowUrl.includes('/join')) &&
      hasExpertNetworkPromo &&
      !lowHtml.includes('requirements') &&
      !lowHtml.includes('responsibilities')
    ) {
      signals.push({
        name: 'expert_network_splash',
        strength: 0.92,
        isNegativeForIndividualJob: true,
        description: 'Page promotes joining a contributor pool/expert network rather than a specific vacancy',
      })
      return {
        state: 'EXPERT_NETWORK_SIGNUP',
        isIngestibleAsJob: false,
        confidence: 0.92,
        signals,
        quarantineReason: 'Generic expert-network contributor splash is not an individual job vacancy',
      }
    }

    // 4. Check for Career Landing Page / Index
    if (
      (lowUrl.endsWith('/careers') || lowUrl.endsWith('/jobs') || lowUrl.endsWith('/careers/') || lowUrl.endsWith('/jobs/')) &&
      !/\d{4,}/.test(lowUrl) && // no numeric requisition ID in URL
      !lowUrl.includes('/detail/')
    ) {
      // Check if it's a listing directory
      const jobLinkMatches = (html.match(/href=["'][^"']*(?:jobs?|careers?)\/[0-9a-z_-]+["']/gi) || []).length
      if (jobLinkMatches >= 3) {
        signals.push({
          name: 'multiple_child_job_links',
          strength: 0.88,
          isNegativeForIndividualJob: true,
          description: `Found ${jobLinkMatches} child job links indicating directory or index`,
        })
        return {
          state: 'JOB_LISTING_INDEX',
          isIngestibleAsJob: false,
          confidence: 0.90,
          signals,
          quarantineReason: 'Job listing directory/index should generate child URLs for crawler, not be a single vacancy',
        }
      }

      if (hasExpertNetworkPromo) {
        signals.push({
          name: 'career_promotional_splash',
          strength: 0.85,
          isNegativeForIndividualJob: true,
          description: 'Promotional career splash containing employer branding rather than vacancy specs',
        })
        return {
          state: 'CAREER_LANDING_PAGE',
          isIngestibleAsJob: false,
          confidence: 0.88,
          signals,
          quarantineReason: 'General career portal splash cannot become an individual job record',
        }
      }
    }

    // 5. Positive Signal Evaluation for INDIVIDUAL_JOB or ATS_JOB_DETAIL
    // Mandatory Rule: Neither JSON-LD nor an Apply button alone can validate a vacancy.
    // Multiple independent signals required: specific title + employer + duties/qualifications + direct apply/req ID.
    let positiveSignalCount = 0
    let positiveScore = 0

    // Signal A: Schema.org JobPosting JSON-LD
    const hasJsonLdJob = lowHtml.includes('schema.org') && lowHtml.includes('jobposting')
    if (hasJsonLdJob) {
      positiveSignalCount++
      positiveScore += 0.25
      signals.push({
        name: 'json_ld_jobposting',
        strength: 0.95,
        description: 'Contains valid Schema.org/JobPosting structured data',
      })
    }

    // Signal B: Specific Duty / Requirement Headings (Responsibilities, Qualifications, Requirements)
    const headingMatches = JOB_DETAIL_HEADINGS.filter((h) => lowHtml.includes(h))
    if (headingMatches.length >= 2) {
      positiveSignalCount++
      positiveScore += 0.35
      signals.push({
        name: 'job_specification_sections',
        strength: 0.85,
        description: `Found standard vacancy duty/qualification sections: ${headingMatches.slice(0, 3).join(', ')}`,
      })
    }

    // Signal C: Recognized ATS Requisition Path
    const isAtsUrl = /(?:greenhouse\.io|lever\.co|myworkdayjobs\.com|ashbyhq\.com|smartrecruiters\.com|workable\.com|bamboohr\.com|icims\.com)\/[^/]+\/(?:jobs|requisitions|job)\//i.test(
      url
    )
    if (isAtsUrl) {
      positiveSignalCount++
      positiveScore += 0.35
      signals.push({
        name: 'recognized_ats_path',
        strength: 0.95,
        description: 'URL conforms to verified ATS individual requisition schema',
      })
    }

    // Signal D: Requisition ID Extraction
    const reqMatch = html.match(/(?:req(?:uisition)?|job)\s*(?:id|#|number)?[:\s]+([a-z0-9_-]{4,15})/i)
    let detectedReqId: string | undefined
    if (reqMatch && reqMatch[1]) {
      detectedReqId = reqMatch[1]
      positiveSignalCount++
      positiveScore += 0.25
      signals.push({
        name: 'explicit_requisition_id',
        strength: 0.8,
        description: `Found explicit requisition identifier '${detectedReqId}'`,
      })
    }

    // Signal E: Specific Vacancy Title (Distinct from generic company marketing slogans)
    const isGenericTitle = MARKETING_PHRASES.some((phrase) => lowTitle.includes(phrase)) || lowTitle.length < 5
    if (!isGenericTitle && title.trim().length > 0) {
      positiveSignalCount++
      positiveScore += 0.2
      signals.push({
        name: 'specific_vacancy_title',
        strength: 0.75,
        description: `Specific job title '${title.trim()}' verified distinct from marketing slogans`,
      })
    }

    // Signal F: Direct Requisition Application Destination
    const hasDirectApplyDestination =
      /href=["'](https?:\/\/[^"'\s>]+(?:\/apply|\/application|#app)[^"'\s>]*)["']/i.test(html) ||
      lowUrl.includes('/apply') ||
      lowUrl.includes('#app')
    if (hasDirectApplyDestination) {
      positiveSignalCount++
      positiveScore += 0.15
      signals.push({
        name: 'direct_application_destination',
        strength: 0.8,
        description: 'Contains direct requisition application destination',
      })
    }

    // MULTI-SIGNAL GATE:
    // ATS_JOB_DETAIL requires: recognized ATS path + at least 1 other independent signal (e.g. duty headings or req ID).
    if (isAtsUrl && (headingMatches.length >= 1 || detectedReqId || hasJsonLdJob)) {
      return {
        state: 'ATS_JOB_DETAIL',
        isIngestibleAsJob: true,
        confidence: Math.min(0.99, positiveScore),
        signals,
        detectedRequisitionId: detectedReqId,
      }
    }

    // INDIVIDUAL_JOB strictly requires AT LEAST 3 independent signals including duty headings.
    // JSON-LD or Apply button alone CANNOT satisfy this gate!
    if (positiveSignalCount >= 3 && headingMatches.length >= 2 && !isGenericTitle) {
      return {
        state: 'INDIVIDUAL_JOB',
        isIngestibleAsJob: true,
        confidence: Math.min(0.95, positiveScore),
        signals,
        detectedRequisitionId: detectedReqId,
      }
    }

    // If marketing signals dominate, classify as promotional marketing
    if (hasExpertNetworkPromo) {
      return {
        state: 'RECRUITMENT_MARKETING_PAGE',
        isIngestibleAsJob: false,
        confidence: 0.8,
        signals,
        quarantineReason: 'Promotional recruitment copy lacks required duties, qualifications, and requisition details',
      }
    }

    // Default Fallback
    return {
      state: 'UNKNOWN',
      isIngestibleAsJob: false,
      confidence: 0.4,
      signals,
      quarantineReason: 'Insufficient structured signals to verify as an authentic individual job vacancy',
    }
  }
}

export const globalPageClassifier = new PageClassifierEngine()
