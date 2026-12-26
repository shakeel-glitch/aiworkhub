import { ExternalJob, JobDuplicateRecord } from '../types'

export class DeduplicationService {
  /**
   * Generates a deterministic signature based on canonical URL or title+company
   */
  static getSignature(job: ExternalJob): { urlSig: string; titleSig: string } {
    const urlSig = job.canonicalApplicationUrl.toLowerCase().replace(/https?:\/\//, '').replace(/\/$/, '')
    const cleanTitle = job.title.toLowerCase().replace(/[^a-z0-9]/g, '')
    const cleanCompany = job.company.toLowerCase().replace(/[^a-z0-9]/g, '')
    const titleSig = `${cleanCompany}_${cleanTitle}`

    return { urlSig, titleSig }
  }

  /**
   * Compare a candidate job against existing jobs in memory or cache
   */
  static checkDuplicate(
    candidate: ExternalJob,
    existingJobs: ExternalJob[]
  ): { isDuplicate: boolean; duplicateRecord?: JobDuplicateRecord } {
    const { urlSig, titleSig } = this.getSignature(candidate)

    for (const existing of existingJobs) {
      if (existing.id === candidate.id) {
        continue
      }

      const existingSigs = this.getSignature(existing)

      // Exact URL match
      if (urlSig === existingSigs.urlSig) {
        return {
          isDuplicate: true,
          duplicateRecord: {
            id: `dup_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            canonicalJobId: existing.id,
            duplicateExternalId: candidate.externalJobId,
            sourceId: existing.sourceId,
            duplicateSourceId: candidate.sourceId,
            title: candidate.title,
            company: candidate.company,
            canonicalUrl: candidate.canonicalApplicationUrl,
            similarityScore: 1.0,
            matchedFields: ['canonicalApplicationUrl'],
            detectedAt: new Date().toISOString(),
          },
        }
      }

      // Title & Company match
      if (titleSig === existingSigs.titleSig && candidate.category === existing.category) {
        return {
          isDuplicate: true,
          duplicateRecord: {
            id: `dup_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            canonicalJobId: existing.id,
            duplicateExternalId: candidate.externalJobId,
            sourceId: existing.sourceId,
            duplicateSourceId: candidate.sourceId,
            title: candidate.title,
            company: candidate.company,
            canonicalUrl: candidate.canonicalApplicationUrl,
            similarityScore: 0.92,
            matchedFields: ['title', 'company', 'category'],
            detectedAt: new Date().toISOString(),
          },
        }
      }
    }

    return { isDuplicate: false }
  }
}
