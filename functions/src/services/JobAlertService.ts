import { ExternalJob, WorkerJobPreferences, JobAlert } from '../types'

export class JobAlertService {
  /**
   * Evaluates if an external job matches a worker's preferences
   */
  static isMatch(job: ExternalJob, prefs: WorkerJobPreferences): { matched: boolean; reasons: string[] } {
    const reasons: string[] = []

    // 1. Remote preference
    if (prefs.remoteOnly && !job.isRemote) {
      return { matched: false, reasons }
    }

    // 2. Category match
    if (prefs.preferredCategories && prefs.preferredCategories.length > 0) {
      if (prefs.preferredCategories.includes(job.category)) {
        reasons.push(`Category: ${job.category}`)
      } else {
        return { matched: false, reasons }
      }
    }

    // 3. Language match
    if (prefs.languages && prefs.languages.length > 0) {
      const hasLang = prefs.languages.some((l) =>
        job.languages.map((jl) => jl.toLowerCase()).includes(l.toLowerCase())
      )
      if (hasLang) {
        reasons.push('Language match')
      }
    }

    // 4. Skills match
    if (prefs.skills && prefs.skills.length > 0) {
      const hasSkill = prefs.skills.some((s) =>
        job.skills.map((js) => js.toLowerCase()).includes(s.toLowerCase())
      )
      if (hasSkill) {
        reasons.push('Skills match')
      }
    }

    // 5. Country eligibility
    if (prefs.country) {
      const matchesCountry =
        job.countryEligibility.includes('Global') ||
        job.countryEligibility.some((c) => c.toLowerCase() === prefs.country.toLowerCase())

      if (!matchesCountry) {
        return { matched: false, reasons }
      }
    }

    return { matched: reasons.length > 0, reasons }
  }

  /**
   * Construct alert document to be stored in job_alerts collection
   */
  static createAlertRecord(workerUid: string, job: ExternalJob, reasons: string[]): JobAlert {
    return {
      id: `alert_${workerUid}_${job.id}_${Date.now().toString(36)}`,
      workerUid,
      jobId: job.id,
      jobTitle: job.title,
      sourceName: job.sourceName,
      category: job.category,
      status: 'queued',
      matchedOn: reasons,
      createdAt: new Date().toISOString(),
    }
  }
}
