import { RawJobPayload, ExternalJob, ExternalJobSource } from '../types'
import { AiClassifierService } from './AiClassifierService'

export class NormalizationService {
  /**
   * Transforms raw payload into a validated, normalized ExternalJob
   */
  static normalize(raw: RawJobPayload, source: ExternalJobSource): ExternalJob | null {
    // 1. Mandatory validation
    if (!raw.title || !raw.url) {
      return null
    }

    const canonicalUrl = this.sanitizeUrl(raw.url)
    if (!canonicalUrl) {
      return null
    }

    const normalizedTitle = this.cleanTitle(raw.title)
    const company = raw.company?.trim() || source.name
    const location = raw.location?.trim() || 'Remote'
    const isRemote =
      raw.isRemote !== undefined
        ? raw.isRemote
        : /remote|anywhere|work from home|wfh/i.test(`${raw.title} ${location} ${raw.description || ''}`)

    // 2. AI Categorization
    const { category } = AiClassifierService.classify(
      normalizedTitle,
      raw.description || raw.blurb || '',
      raw.categoryHint
    )

    // 3. Skills and Languages extraction
    const languages = this.extractLanguages(`${raw.title} ${raw.description || ''} ${(raw.languages || []).join(' ')}`)
    const skills = this.extractSkills(`${raw.title} ${category} ${(raw.skills || []).join(' ')}`)

    // 4. Country eligibility extraction
    const countryEligibility = this.extractCountries(
      `${location} ${raw.description || ''} ${(raw.countryEligibility || []).join(' ')}`
    )

    // 5. Compensation: strictly only if published by source, never invented
    const compensation = raw.compensation ? raw.compensation.trim() : null

    // 6. Composite ID
    const safeExternalId = encodeURIComponent(raw.externalId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(-40))
    const id = `${source.id}_${safeExternalId}`

    const now = new Date().toISOString()

    return {
      id,
      sourceId: source.id,
      sourceName: source.name,
      externalJobId: raw.externalId,
      title: normalizedTitle,
      company,
      blurb: raw.blurb || `${category} opportunity with ${company}. Verified external listing.`,
      description: raw.description || raw.blurb || '',
      category,
      skills,
      languages,
      countryEligibility,
      isRemote,
      location,
      compensation,
      canonicalApplicationUrl: canonicalUrl,
      status: 'published',
      clickCount: 0,
      publishedAt: raw.publishedAt || now,
      expiresAt: raw.expiresAt || null,
      lastVerifiedAt: now,
      createdAt: now,
      updatedAt: now,
    }
  }

  static cleanTitle(title: string): string {
    return title
      .replace(/\s+/g, ' ')
      .replace(/^(hiring|urgent|new):\s*/i, '')
      .trim()
  }

  static sanitizeUrl(urlString: string): string | null {
    try {
      const parsed = new URL(urlString)
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
      // Strip common tracking affiliate junk if present
      parsed.searchParams.delete('fbclid')
      parsed.searchParams.delete('gclid')
      return parsed.toString()
    } catch {
      return null
    }
  }

  static extractLanguages(text: string): string[] {
    const recognized = ['English', 'Hindi', 'Tamil', 'Telugu', 'Bengali', 'Marathi', 'Gujarati', 'Kannada', 'Malayalam']
    const found = new Set<string>()

    for (const lang of recognized) {
      const regex = new RegExp(`\\b${lang}\\b`, 'i')
      if (regex.test(text)) {
        found.add(lang)
      }
    }

    if (found.size === 0) {
      found.add('English')
    }

    return Array.from(found)
  }

  static extractSkills(text: string): string[] {
    const list = [
      'Annotation',
      'Evaluation',
      'Transcription',
      'Python',
      'Data Collection',
      'Quality Review',
      'Safety',
      'NLP',
      'Computer Vision',
      'Linguistics',
    ]
    const found = new Set<string>()

    for (const s of list) {
      if (new RegExp(`\\b${s}\\b`, 'i').test(text)) {
        found.add(s)
      }
    }

    if (found.size === 0) {
      found.add('AI Data')
    }

    return Array.from(found)
  }

  static extractCountries(text: string): string[] {
    const countries = ['India', 'United States', 'Canada', 'United Kingdom', 'Germany', 'Australia', 'Global']
    const found = new Set<string>()

    for (const c of countries) {
      if (new RegExp(`\\b${c}\\b`, 'i').test(text)) {
        found.add(c)
      }
    }

    if (found.size === 0) {
      found.add('Global')
    }

    return Array.from(found)
  }
}
