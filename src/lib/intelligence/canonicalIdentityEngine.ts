/**
 * WorkHub V11.2 — Three-Outcome Canonical Job Identity & Deduplication Engine
 *
 * Every deduplication resolution strictly produces one of:
 * - CONFIRMED_DUPLICATE: Merges source provenance into existing canonical job.
 * - POSSIBLE_DUPLICATE: Quarantines candidate for review; neither merged nor deleted.
 * - DISTINCT_JOB: Preserves both vacancies as separate canonical records.
 *
 * Enforces deterministic canonical IDs and strict separation of employer vs provider attribution.
 */

export interface SourceProviderReference {
  providerName: string
  sourceUrl: string
  applicationUrl: string
  providerJobId?: string
  discoveredAt: string
  confidence: number
}

export type DeduplicationOutcome = 'CONFIRMED_DUPLICATE' | 'POSSIBLE_DUPLICATE' | 'DISTINCT_JOB'

export interface CanonicalJobRecord {
  canonicalJobId: string
  employer: string // Verified Employer identity
  originalPublisher: string // Source that originally listed it
  discoverySource: string // Platform crawler that discovered it
  applicationProvider: string // Destination application host
  title: string
  canonicalJobUrl: string
  primaryApplicationUrl: string
  requisitionId?: string
  locationKey: string
  isRemote: boolean
  titleFingerprint: string
  descriptionFingerprint: string
  description: string
  skills: string[]
  languages: string[]
  compensation?: string
  firstDiscoveredAt: string
  lastVerifiedAt: string
  sourceProviders: SourceProviderReference[]
  verificationStatus: 'verified' | 'quarantined' | 'closed'
  deduplicationConfidence: number
}

export interface ResolutionResult {
  action: DeduplicationOutcome
  canonicalJob?: CanonicalJobRecord
  matchedCanonicalId?: string
  confidence: number
  reasons: string[]
  quarantineReason?: string
}

export interface QuarantinedDuplicateItem {
  quarantineId: string
  incomingJob: any
  candidateMatches: CanonicalJobRecord[]
  reason: string
  timestamp: string
}

/**
 * Generates a deterministic canonical ID from employer and unique requisition or URL.
 */
export function generateDeterministicCanonicalId(employer: string, identifier: string): string {
  const raw = `${employer.toLowerCase().trim()}::${identifier.toLowerCase().trim()}`
  let hash = 0
  for (let i = 0; i < raw.length; i++) {
    hash = (hash << 5) - hash + raw.charCodeAt(i)
    hash |= 0
  }
  return `canon_${Math.abs(hash).toString(36)}`
}

/**
 * Creates a normalized fingerprint of title or description for resilient matching.
 */
function createTextFingerprint(text: string): string {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .sort()
    .join(' ')
}

/**
 * Computes Jaccard word token similarity between two strings (0.0 to 1.0).
 */
function computeSimilarity(a: string, b: string): number {
  const setA = new Set(a.split(' ').filter(Boolean))
  const setB = new Set(b.split(' ').filter(Boolean))
  if (setA.size === 0 || setB.size === 0) return 0

  let common = 0
  for (const item of setA) {
    if (setB.has(item)) common++
  }
  const union = new Set([...setA, ...setB]).size
  return union > 0 ? common / union : 0
}

export class CanonicalJobIdentityEngine {
  private registry = new Map<string, CanonicalJobRecord>()
  private quarantinedDuplicates = new Map<string, QuarantinedDuplicateItem>()

  /**
   * Resolves an incoming job opportunity against the canonical registry
   * with strict 3-outcome deduplication.
   */
  public resolveJob(incoming: {
    employerName: string
    title: string
    sourceProvider: string
    sourceUrl: string
    applicationUrl?: string
    requisitionId?: string
    providerJobId?: string
    location?: string
    isRemote?: boolean
    description?: string
    skills?: string[]
    languages?: string[]
    compensation?: string
  }): ResolutionResult {
    const now = new Date().toISOString()
    const normEmployer = (incoming.employerName || 'AI Network Partner').trim()
    const normTitle = (incoming.title || 'AI Specialist').trim()
    const normLocation = (incoming.location || 'Remote (Global)').trim().toLowerCase()
    const isRemote = incoming.isRemote ?? /remote|anywhere|india & global/i.test(normLocation)
    const titleFp = createTextFingerprint(normTitle)
    const descFp = createTextFingerprint(incoming.description || `${normTitle} at ${normEmployer}`)
    const reqId = incoming.requisitionId?.trim()

    let possibleDuplicateCandidate: CanonicalJobRecord | null = null
    let possibleDuplicateReason = ''

    // 1. Check against existing canonical records
    for (const existing of this.registry.values()) {
      const sameEmployer = existing.employer.toLowerCase() === normEmployer.toLowerCase()

      // Exact Requisition ID + Same Employer -> CONFIRMED_DUPLICATE
      if (reqId && existing.requisitionId && reqId.toLowerCase() === existing.requisitionId.toLowerCase() && sameEmployer) {
        return this.mergeConfirmedDuplicate(existing, incoming, now, 'Exact requisition ID match under identical employer')
      }

      // Exact Canonical URL Match -> CONFIRMED_DUPLICATE
      if (existing.canonicalJobUrl === incoming.sourceUrl) {
        return this.mergeConfirmedDuplicate(existing, incoming, now, 'Exact canonical URL match')
      }

      // Distinct Requisition ID Preservation -> STRICTLY DISTINCT_JOB
      if (reqId && existing.requisitionId && reqId.toLowerCase() !== existing.requisitionId.toLowerCase()) {
        continue // Skip, strictly preserve as distinct opening
      }

      // Materially different location preservation
      if (existing.isRemote !== isRemote || (!isRemote && existing.locationKey !== normLocation)) {
        continue
      }

      // Cross-Provider Syndication Similarity Calculation
      const titleSim = computeSimilarity(existing.titleFingerprint, titleFp)
      const descSim = computeSimilarity(existing.descriptionFingerprint, descFp)

      // High-confidence syndication across providers (Title >= 0.88 & Desc >= 0.80)
      if (titleSim >= 0.88 && descSim >= 0.8 && existing.isRemote === isRemote) {
        if (sameEmployer) {
          return this.mergeConfirmedDuplicate(
            existing,
            incoming,
            now,
            `Cross-provider syndication verified (Title sim: ${Math.round(titleSim * 100)}%, Desc sim: ${Math.round(descSim * 100)}%)`
          )
        } else {
          // Differing employer with identical/similar content must NEVER be blindly merged.
          // It must be quarantined as POSSIBLE_DUPLICATE for human review.
          if (!possibleDuplicateCandidate) {
            possibleDuplicateCandidate = existing
            possibleDuplicateReason = `High content overlap between differing employers (${existing.employer} vs ${normEmployer}); quarantined for verification`
          }
          continue
        }
      }

      // Ambiguous / Borderline similarity -> POSSIBLE_DUPLICATE (Quarantine, neither merged nor deleted)
      if ((titleSim >= 0.70 || (sameEmployer && titleSim >= 0.60)) && !possibleDuplicateCandidate) {
        possibleDuplicateCandidate = existing
        possibleDuplicateReason = `Borderline similarity (Title: ${Math.round(titleSim * 100)}%, Desc: ${Math.round(descSim * 100)}%) requires review`
      }
    }

    // 2. If borderline duplicate detected without exact req ID or verified syndication -> POSSIBLE_DUPLICATE
    if (possibleDuplicateCandidate) {
      const quarantineId = `pos_dup_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`
      this.quarantinedDuplicates.set(quarantineId, {
        quarantineId,
        incomingJob: incoming,
        candidateMatches: [possibleDuplicateCandidate],
        reason: possibleDuplicateReason,
        timestamp: now,
      })

      return {
        action: 'POSSIBLE_DUPLICATE',
        confidence: 0.65,
        matchedCanonicalId: possibleDuplicateCandidate.canonicalJobId,
        reasons: [possibleDuplicateReason],
        quarantineReason: 'Record quarantined in review queue; uncertain duplicates are never auto-merged',
      }
    }

    // 3. New Unique Canonical Record -> DISTINCT_JOB
    const canonicalJobId = generateDeterministicCanonicalId(normEmployer, reqId || incoming.sourceUrl)
    const newRecord: CanonicalJobRecord = {
      canonicalJobId,
      employer: normEmployer,
      originalPublisher: incoming.sourceProvider,
      discoverySource: 'WorkHub Continuous Acquisition Engine',
      applicationProvider: incoming.applicationUrl ? new URL(incoming.applicationUrl).hostname : incoming.sourceProvider,
      title: normTitle,
      canonicalJobUrl: incoming.sourceUrl,
      primaryApplicationUrl: incoming.applicationUrl || incoming.sourceUrl,
      requisitionId: reqId,
      locationKey: normLocation,
      isRemote,
      titleFingerprint: titleFp,
      descriptionFingerprint: descFp,
      description: incoming.description || `Verified ${normTitle} opportunity from ${normEmployer}.`,
      skills: incoming.skills || ['AI Evaluation', 'Quality Control'],
      languages: incoming.languages || ['English'],
      compensation: incoming.compensation || 'Not disclosed',
      firstDiscoveredAt: now,
      lastVerifiedAt: now,
      sourceProviders: [
        {
          providerName: incoming.sourceProvider,
          sourceUrl: incoming.sourceUrl,
          applicationUrl: incoming.applicationUrl || incoming.sourceUrl,
          providerJobId: incoming.providerJobId,
          discoveredAt: now,
          confidence: 0.95,
        },
      ],
      verificationStatus: 'verified',
      deduplicationConfidence: 1.0,
    }

    this.registry.set(canonicalJobId, newRecord)

    return {
      action: 'DISTINCT_JOB',
      canonicalJob: newRecord,
      confidence: 1.0,
      reasons: ['Initial discovery of unique vacancy'],
    }
  }

  private mergeConfirmedDuplicate(
    existing: CanonicalJobRecord,
    incoming: any,
    now: string,
    reason: string
  ): ResolutionResult {
    const existingRef = existing.sourceProviders.find(
      (p) => p.providerName.toLowerCase() === incoming.sourceProvider.toLowerCase()
    )

    if (!existingRef) {
      existing.sourceProviders.push({
        providerName: incoming.sourceProvider,
        sourceUrl: incoming.sourceUrl,
        applicationUrl: incoming.applicationUrl || incoming.sourceUrl,
        providerJobId: incoming.providerJobId,
        discoveredAt: now,
        confidence: 0.95,
      })
    }

    existing.lastVerifiedAt = now

    // Keep direct requisition apply link
    if (incoming.applicationUrl && !existing.primaryApplicationUrl.includes('/apply') && incoming.applicationUrl.includes('/apply')) {
      existing.primaryApplicationUrl = incoming.applicationUrl
    }

    return {
      action: 'CONFIRMED_DUPLICATE',
      canonicalJob: existing,
      matchedCanonicalId: existing.canonicalJobId,
      confidence: 0.98,
      reasons: [reason],
    }
  }

  public getCanonicalJob(id: string): CanonicalJobRecord | undefined {
    return this.registry.get(id)
  }

  public getAllCanonicalJobs(): CanonicalJobRecord[] {
    return Array.from(this.registry.values())
  }

  public getQuarantinedPossibleDuplicates(): QuarantinedDuplicateItem[] {
    return Array.from(this.quarantinedDuplicates.values())
  }

  public clearRegistry() {
    this.registry.clear()
    this.quarantinedDuplicates.clear()
  }

  public getStats() {
    let totalProviderRefs = 0
    let syndicatedCount = 0

    for (const job of this.registry.values()) {
      totalProviderRefs += job.sourceProviders.length
      if (job.sourceProviders.length > 1) {
        syndicatedCount++
      }
    }

    return {
      totalCanonicalJobs: this.registry.size,
      totalProviderReferences: totalProviderRefs,
      syndicatedMultiSourceJobs: syndicatedCount,
      duplicatesEliminated: totalProviderRefs - this.registry.size,
      quarantinedPossibleDuplicates: this.quarantinedDuplicates.size,
    }
  }
}

export const globalCanonicalIdentity = new CanonicalJobIdentityEngine()
