/**
 * WorkHub V7 — Autonomous ATS & Recruitment Platform Discovery Engine
 *
 * Implements a pluggable ATS detection and adaptation architecture.
 * Identifies both known ATS infrastructure (Greenhouse, Lever, Workday, etc.)
 * and autonomously discovers unknown/proprietary recruitment engines.
 */

export interface AtsSignature {
  name: string
  category: 'hosted_ats' | 'enterprise_erp' | 'custom_portal' | 'unknown_proprietary'
  hostPatterns: RegExp[]
  htmlSignatures: RegExp[]
  urlRequisitionPatterns: RegExp[]
}

export interface AtsDetectionResult {
  atsName: string
  category: AtsSignature['category']
  confidence: number
  evidence: string[]
  requisitionPatternMatched?: string
  isKnownAts: boolean
}

export interface UnknownAtsQueueItem {
  id: string
  domain: string
  sampleUrl: string
  detectedSignatures: string[]
  evidenceSnippet: string
  confidence: number
  discoveredAt: string
}

const KNOWN_SIGNATURES: AtsSignature[] = [
  {
    name: 'Greenhouse',
    category: 'hosted_ats',
    hostPatterns: [/boards\.greenhouse\.io/i, /job-boards\.greenhouse\.io/i, /api\.greenhouse\.io/i],
    htmlSignatures: [/id="grnhse_app"/i, /gh_jid/i, /greenhouse\.io\/embed/i, /data-mapped="true"/i],
    urlRequisitionPatterns: [/\/jobs\/([0-9]{5,10})/i, /[?&]gh_jid=([0-9]{5,10})/i],
  },
  {
    name: 'Lever',
    category: 'hosted_ats',
    hostPatterns: [/jobs\.lever\.co/i, /api\.lever\.co/i],
    htmlSignatures: [/class="lever-job"/i, /lever-posting/i, /data-qa="btn-apply"/i],
    urlRequisitionPatterns: [/\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i],
  },
  {
    name: 'Workday',
    category: 'enterprise_erp',
    hostPatterns: [/myworkdayjobs\.com/i, /wd[0-9]\.myworkday\.com/i],
    htmlSignatures: [/workday\.com/i, /data-automation-id="jobPostingHeader"/i, /data-uxi-element-id/i],
    urlRequisitionPatterns: [/\/job\/[^/]+\/([A-Z0-9_-]+)/i, /\/job\/([0-9a-z_-]+)/i],
  },
  {
    name: 'SmartRecruiters',
    category: 'hosted_ats',
    hostPatterns: [/smartrecruiters\.com/i, /jobs\.smartrecruiters\.com/i],
    htmlSignatures: [/smartrecruiters\.com/i, /data-analytics-element="apply-button"/i],
    urlRequisitionPatterns: [/\/([0-9a-z]{8}-[0-9a-z]{4}-[0-9a-z]{4}-[0-9a-z]{4}-[0-9a-z]{12})/i],
  },
  {
    name: 'Ashby',
    category: 'hosted_ats',
    hostPatterns: [/jobs\.ashbyhq\.com/i],
    htmlSignatures: [/ashbyhq\.com/i, /__ASHBY_DATA__/i, /ashby-job-board/i],
    urlRequisitionPatterns: [/\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i],
  },
  {
    name: 'BambooHR',
    category: 'hosted_ats',
    hostPatterns: [/bamboohr\.com/i],
    htmlSignatures: [/bamboohr\.com\/careers/i, /BambooHR-App/i],
    urlRequisitionPatterns: [/\/jobs\/view\.php\?id=([0-9]+)/i],
  },
  {
    name: 'Workable',
    category: 'hosted_ats',
    hostPatterns: [/apply\.workable\.com/i, /workable\.com/i],
    htmlSignatures: [/workable\.com/i, /data-ui="job-apply"/i],
    urlRequisitionPatterns: [/\/j\/([A-Z0-9]{8,12})/i],
  },
  {
    name: 'iCIMS',
    category: 'enterprise_erp',
    hostPatterns: [/icims\.com/i],
    htmlSignatures: [/icims\.com/i, /iCIMS_JobContent/i],
    urlRequisitionPatterns: [/\/jobs\/([0-9]{4,8})\//i],
  },
  {
    name: 'Taleo Oracle',
    category: 'enterprise_erp',
    hostPatterns: [/taleo\.net/i, /oraclecloud\.com/i],
    htmlSignatures: [/taleo/i, /requisitionList/i],
    urlRequisitionPatterns: [/\/jobdetail\.ftl\?job=([0-9A-Z_-]+)/i],
  },
]

export class AtsDiscoveryEngine {
  private unknownAtsQueue: UnknownAtsQueueItem[] = []

  /**
   * Fingerprints the given page URL and HTML content to identify the underlying ATS.
   */
  public detectAts(url: string, html: string = ''): AtsDetectionResult {
    const evidence: string[] = []

    // 1. Check known signatures
    for (const sig of KNOWN_SIGNATURES) {
      let matched = false

      // Check Host patterns
      for (const hostPat of sig.hostPatterns) {
        if (hostPat.test(url)) {
          evidence.push(`Matched host pattern: ${hostPat.source}`)
          matched = true
          break
        }
      }

      // Check URL Requisition patterns
      let reqMatchedPattern: string | undefined
      for (const reqPat of sig.urlRequisitionPatterns) {
        if (reqPat.test(url)) {
          reqMatchedPattern = reqPat.source
          evidence.push(`Matched requisition URL pattern: ${reqPat.source}`)
          matched = true
          break
        }
      }

      // Check HTML DOM signatures
      if (html) {
        for (const htmlSig of sig.htmlSignatures) {
          if (htmlSig.test(html)) {
            evidence.push(`Matched HTML signature: ${htmlSig.source}`)
            matched = true
            break
          }
        }
      }

      if (matched) {
        return {
          atsName: sig.name,
          category: sig.category,
          confidence: Math.min(1.0, 0.7 + evidence.length * 0.1),
          evidence,
          requisitionPatternMatched: reqMatchedPattern,
          isKnownAts: true,
        }
      }
    }

    // 2. Heuristic Detection of Unknown / Proprietary Recruitment Platforms
    const unknownEvidence: string[] = []
    let unknownConfidence = 0

    if (html) {
      // Check for structured resume upload form
      if (/<input[^>]+type=["']file["'][^>]+(accept=["'][^"']*pdf|resume|cv)/i.test(html)) {
        unknownEvidence.push('Contains structured resume / CV file upload input')
        unknownConfidence += 0.35
      }

      // Check for application submit button
      if (/<button[^>]*>[\s\S]*?(apply\s+now|submit\s+application|apply\s+for\s+this\s+job)[\s\S]*?<\/button>/i.test(html)) {
        unknownEvidence.push('Contains explicit application submission button')
        unknownConfidence += 0.3
      }

      // Check for schema.org/JobPosting JSON-LD
      if (/"@type"\s*:\s*"JobPosting"/i.test(html)) {
        unknownEvidence.push('Contains schema.org/JobPosting structured JSON-LD')
        unknownConfidence += 0.3
      }

      // Check for requisition ID labels
      if (/(requisition\s*id|job\s*code|job\s*id)\s*[:#]\s*[A-Z0-9_-]+/i.test(html)) {
        unknownEvidence.push('Contains structured Requisition ID label')
        unknownConfidence += 0.2
      }
    }

    if (unknownConfidence >= 0.5) {
      const item: UnknownAtsQueueItem = {
        id: `unk_ats_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        domain: new URL(url).hostname,
        sampleUrl: url,
        detectedSignatures: unknownEvidence,
        evidenceSnippet: html.slice(0, 300),
        confidence: Math.min(0.95, unknownConfidence),
        discoveredAt: new Date().toISOString(),
      }

      this.unknownAtsQueue.push(item)

      return {
        atsName: 'Proprietary / Unknown ATS Engine',
        category: 'unknown_proprietary',
        confidence: item.confidence,
        evidence: unknownEvidence,
        isKnownAts: false,
      }
    }

    return {
      atsName: 'Standard Web Platform',
      category: 'custom_portal',
      confidence: 0.2,
      evidence: ['No specific ATS signatures matched'],
      isKnownAts: false,
    }
  }

  public getUnknownAtsQueue(): UnknownAtsQueueItem[] {
    return [...this.unknownAtsQueue]
  }

  public clearQueue() {
    this.unknownAtsQueue = []
  }
}

export const globalAtsDiscovery = new AtsDiscoveryEngine()
