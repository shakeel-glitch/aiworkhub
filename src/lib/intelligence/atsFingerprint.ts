/**
 * WorkHub V9 — ATS Fingerprinting & Adaptive Requisition Adapter Engine
 *
 * Fingerprints known Enterprise Applicant Tracking Systems (Greenhouse, Lever,
 * Workday, Ashby, SmartRecruiters, Workable, BambooHR, iCIMS, Taleo)
 * and generates structural adapters for newly discovered unknown platforms.
 */

export type KnownAtsProvider =
  | 'greenhouse'
  | 'lever'
  | 'workday'
  | 'ashby'
  | 'smartrecruiters'
  | 'workable'
  | 'bamboohr'
  | 'icims'
  | 'taleo'
  | 'custom_ats'
  | 'unknown'

export interface AtsFingerprintResult {
  provider: KnownAtsProvider
  confidence: number
  matchedSignatures: string[]
  detectedRequisitionId?: string
  directApplyUrl?: string
  extractionSchema?: {
    titleSelector?: string
    companySelector?: string
    locationSelector?: string
    applySelector?: string
  }
}

export interface DiscoveredUnknownSource {
  domain: string
  url: string
  firstDiscoveredAt: string
  structuralHints: {
    hasJobPostingJsonLd: boolean
    hasApplyButton: boolean
    listingCountEstimate: number
    sampleRequisitionPattern?: string
  }
  validationStatus: 'pending_investigation' | 'adapter_created' | 'validated' | 'rejected'
}

const ATS_PATTERNS: Array<{
  provider: KnownAtsProvider
  urlRegex: RegExp
  domSignatures: string[]
  applyUrlExtractor?: (url: string, html: string) => string | undefined
}> = [
  {
    provider: 'greenhouse',
    urlRegex: /(?:boards\.greenhouse\.io|job-boards\.greenhouse\.io|greenhouse\.io)/i,
    domSignatures: ['#app_body', '.application-form', 'form#application_form', 'grnhse_iframe'],
    applyUrlExtractor: (url) => (url.includes('/jobs/') ? `${url.split('?')[0]}#app` : undefined),
  },
  {
    provider: 'lever',
    urlRegex: /jobs\.lever\.co/i,
    domSignatures: ['.posting-headline', '.postings-btn-wrapper', '.template-btn-submit'],
    applyUrlExtractor: (url) => (url.endsWith('/apply') ? url : `${url.split('?')[0]}/apply`),
  },
  {
    provider: 'workday',
    urlRegex: /(?:myworkdayjobs\.com|workday\.com)/i,
    domSignatures: ['[data-automation-id="jobPostingHeader"]', '[data-automation-id="adventureButton"]', 'wd-JobDetail'],
  },
  {
    provider: 'ashby',
    urlRegex: /jobs\.ashbyhq\.com/i,
    domSignatures: ['[data-testid="job-post-header"]', '.ashby-application-form'],
    applyUrlExtractor: (url) => (url.endsWith('/application') ? url : `${url.split('?')[0]}/application`),
  },
  {
    provider: 'smartrecruiters',
    urlRegex: /jobs\.smartrecruiters\.com/i,
    domSignatures: ['.job-detail', '.js-apply-button', 'sm-apply'],
  },
  {
    provider: 'workable',
    urlRegex: /apply\.workable\.com/i,
    domSignatures: ['[data-ui="job-title"]', '[data-ui="overview-apply-button"]'],
  },
  {
    provider: 'bamboohr',
    urlRegex: /\.bamboohr\.com\/careers\//i,
    domSignatures: ['.BambooHR-ATS-Jobs-List', '.BambooHR-ATS-Job-Details'],
  },
  {
    provider: 'icims',
    urlRegex: /(?:careers-.*\.icims\.com|icims\.com)/i,
    domSignatures: ['.iCIMS_JobContent', '.iCIMS_JobHeader', '.iCIMS_JobAction_Apply'],
  },
  {
    provider: 'taleo',
    urlRegex: /(?:taleo\.net|oraclecloud\.com)/i,
    domSignatures: ['.radiant-job-desc', '.requisition-title'],
  },
]

export class AtsFingerprintEngine {
  private unknownSources = new Map<string, DiscoveredUnknownSource>()

  /**
   * Identifies the ATS provider from URL structure and page HTML content.
   */
  public fingerprintPage(url: string, html = ''): AtsFingerprintResult {
    const matchedSignatures: string[] = []
    let detectedProvider: KnownAtsProvider = 'unknown'
    let confidence = 0.5
    let detectedReqId: string | undefined
    let directApply: string | undefined

    // 1. Check known URL patterns
    for (const item of ATS_PATTERNS) {
      if (item.urlRegex.test(url)) {
        detectedProvider = item.provider
        confidence = 0.95
        matchedSignatures.push(`url_pattern:${item.provider}`)
        if (item.applyUrlExtractor) {
          directApply = item.applyUrlExtractor(url, html)
        }
        break
      }
    }

    // 2. Check DOM signatures if HTML provided
    if (html) {
      const lowHtml = html.toLowerCase()

      // Look for DOM classes / IDs of ATS providers
      for (const item of ATS_PATTERNS) {
        for (const sig of item.domSignatures) {
          if (lowHtml.includes(sig.toLowerCase().replace(/[#.[\]]/g, ''))) {
            matchedSignatures.push(`dom_sig:${sig}`)
            if (detectedProvider === 'unknown') {
              detectedProvider = item.provider
              confidence = 0.85
            }
          }
        }
      }

      // Check Requisition ID patterns (e.g. req_12345, Job ID: 98765, #4489)
      const reqMatch = html.match(/(?:req(?:uisition)?|job)\s*(?:id|#|number)?[:\s]+([a-z0-9_-]{4,15})/i)
      if (reqMatch && reqMatch[1]) {
        detectedReqId = reqMatch[1]
        matchedSignatures.push(`req_id_pattern:${detectedReqId}`)
      }

      // Check for Schema.org JobPosting JSON-LD
      if (lowHtml.includes('schema.org') && lowHtml.includes('jobposting')) {
        matchedSignatures.push('json_ld:JobPosting')
      }

      // Direct Apply Link Extraction heuristic
      if (!directApply) {
        const applyMatch = html.match(/href=["'](https?:\/\/[^"'\s>]+(?:\/apply|\/application)[^"'\s>]*)["']/i)
        if (applyMatch && applyMatch[1]) {
          directApply = applyMatch[1]
          matchedSignatures.push('extracted_apply_anchor')
        }
      }
    }

    // 3. If unknown provider but job content detected, register for investigation
    if (detectedProvider === 'unknown' && html) {
      const low = html.toLowerCase()
      const hasJobPosting = low.includes('jobposting')
      const hasApply = low.includes('apply now') || low.includes('submit application')

      if (hasJobPosting || hasApply) {
        try {
          const domain = new URL(url).hostname
          this.unknownSources.set(domain, {
            domain,
            url,
            firstDiscoveredAt: new Date().toISOString(),
            structuralHints: {
              hasJobPostingJsonLd: hasJobPosting,
              hasApplyButton: hasApply,
              listingCountEstimate: (html.match(/class=["'][^"']*job/gi) || []).length,
              sampleRequisitionPattern: detectedReqId,
            },
            validationStatus: 'pending_investigation',
          })
        } catch {}
      }
    }

    return {
      provider: detectedProvider,
      confidence,
      matchedSignatures,
      detectedRequisitionId: detectedReqId,
      directApplyUrl: directApply,
    }
  }

  public getUnknownSources(): DiscoveredUnknownSource[] {
    return Array.from(this.unknownSources.values())
  }
}

export const globalAtsFingerprint = new AtsFingerprintEngine()
