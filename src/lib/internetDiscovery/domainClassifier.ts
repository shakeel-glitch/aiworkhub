/**
 * WorkHub V7 — Autonomous Domain Classifier
 *
 * Classifies discovered internet domains into functional employment entities:
 * - company (Primary employer hiring talent directly)
 * - ats_provider (Hosted applicant tracking / requisition infrastructure)
 * - staffing_agency (Third-party workforce/contingent placement)
 * - job_board (Aggregator / directory)
 * - generic (News, media, generic website)
 * - blocked (Spam, malicious, parked, or forbidden networks)
 */

export type DomainClassificationType =
  | 'company'
  | 'ats_provider'
  | 'staffing_agency'
  | 'job_board'
  | 'generic'
  | 'blocked'

export interface DomainClassificationResult {
  domain: string
  classification: DomainClassificationType
  confidence: number
  reasons: string[]
  isCareerCrawlCandidate: boolean
  knownAtsName?: string
}

const KNOWN_ATS_DOMAINS: Record<string, string> = {
  'greenhouse.io': 'Greenhouse',
  'boards.greenhouse.io': 'Greenhouse',
  'job-boards.greenhouse.io': 'Greenhouse',
  'lever.co': 'Lever',
  'jobs.lever.co': 'Lever',
  'myworkdayjobs.com': 'Workday',
  'smartrecruiters.com': 'SmartRecruiters',
  'jobs.smartrecruiters.com': 'SmartRecruiters',
  'ashbyhq.com': 'Ashby',
  'jobs.ashbyhq.com': 'Ashby',
  'bamboohr.com': 'BambooHR',
  'taleo.net': 'Taleo Oracle',
  'icims.com': 'iCIMS',
  'workable.com': 'Workable',
  'apply.workable.com': 'Workable',
  'jobvite.com': 'Jobvite',
  'recruitee.com': 'Recruitee',
  'breezy.hr': 'Breezy HR',
  'rippling-ats.com': 'Rippling',
  'pinpointhq.com': 'Pinpoint',
}

const KNOWN_JOB_BOARDS = new Set([
  'indeed.com',
  'naukri.com',
  'monster.com',
  'glassdoor.com',
  'simplyhired.com',
  'ziprecruiter.com',
  'careerbuilder.com',
  'shine.com',
  'foundit.in',
  'linkedin.com',
])

const KNOWN_STAFFING_AGENCIES = new Set([
  'randstad.com',
  'adecco.com',
  'manpower.com',
  'allegisgroup.com',
  'roberthalf.com',
  'kellyservices.com',
  'hays.com',
])

const BLOCKED_DOMAINS = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  'example.com',
  'test.com',
  'domain.com',
  'bit.ly',
  'tinyurl.com',
  't.co',
])

export function extractRootDomain(rawHostOrUrl: string): string {
  if (!rawHostOrUrl) return ''
  let host = rawHostOrUrl.trim().toLowerCase()

  if (host.startsWith('http://') || host.startsWith('https://')) {
    try {
      host = new URL(host).hostname
    } catch {
      return host
    }
  }

  // Strip port
  host = host.split(':')[0]
  // Strip www
  host = host.replace(/^www\./, '')

  return host
}

export function classifyDomain(rawHostOrUrl: string): DomainClassificationResult {
  const host = extractRootDomain(rawHostOrUrl)
  const reasons: string[] = []

  // 1. Blocked check
  if (BLOCKED_DOMAINS.has(host) || host.endsWith('.local') || host.endsWith('.invalid')) {
    return {
      domain: host,
      classification: 'blocked',
      confidence: 1.0,
      reasons: ['Blocked domain / private network'],
      isCareerCrawlCandidate: false,
    }
  }

  // 2. Known ATS Check (Exact or subdomain)
  for (const [atsDomain, atsName] of Object.entries(KNOWN_ATS_DOMAINS)) {
    if (host === atsDomain || host.endsWith(`.${atsDomain}`)) {
      return {
        domain: host,
        classification: 'ats_provider',
        confidence: 0.99,
        reasons: [`Matches verified ATS infrastructure pattern: ${atsName}`],
        isCareerCrawlCandidate: true,
        knownAtsName: atsName,
      }
    }
  }

  // 3. Known Job Board Check
  for (const board of KNOWN_JOB_BOARDS) {
    if (host === board || host.endsWith(`.${board}`)) {
      return {
        domain: host,
        classification: 'job_board',
        confidence: 0.95,
        reasons: ['Matches known job aggregator or directory domain'],
        isCareerCrawlCandidate: false, // Don't crawl third-party aggregators endlessly
      }
    }
  }

  // 4. Known Staffing Agency Check
  for (const agency of KNOWN_STAFFING_AGENCIES) {
    if (host === agency || host.endsWith(`.${agency}`)) {
      return {
        domain: host,
        classification: 'staffing_agency',
        confidence: 0.9,
        reasons: ['Matches known contingent/staffing agency'],
        isCareerCrawlCandidate: true,
      }
    }
  }

  // 5. Career Subdomain Pattern (e.g. careers.google.com, jobs.netflix.com)
  if (host.startsWith('careers.') || host.startsWith('jobs.') || host.startsWith('talent.')) {
    reasons.push('Host begins with career/jobs subdomain prefix')
    return {
      domain: host,
      classification: 'company',
      confidence: 0.92,
      reasons,
      isCareerCrawlCandidate: true,
    }
  }

  // 6. Generic Company Domain Default
  return {
    domain: host,
    classification: 'company',
    confidence: 0.75,
    reasons: ['Standard commercial / organizational domain candidate'],
    isCareerCrawlCandidate: true,
  }
}
