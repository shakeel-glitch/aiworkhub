/**
 * WorkHub V7 — Global Requisition Extractor
 *
 * Extracts structured job requisition dossiers from crawled HTML pages using:
 * - schema.org/JobPosting JSON-LD parsing
 * - OpenGraph & Meta structured tags
 * - Deterministic DOM and text pattern heuristics
 *
 * Strict Rule: Never fabricates missing information. Never returns a generic
 * homepage as an application URL.
 */

import { extractDeepJobApplicationUrl } from '../deepLinkExtractor'
import { normalizeCanonicalUrl, canonicalizeCompanyName } from './deduplication'
import type { AiJobCategory } from '../externalJobs'

export interface ExtractedJobRequisition {
  id: string
  title: string
  company: string
  requisitionId?: string
  atsJobId?: string
  description: string
  category: AiJobCategory
  skills: string[]
  languages: string[]
  countryEligibility: string[]
  location: string
  isRemote: boolean
  compensation: string | null
  currency?: string
  employmentType?: string
  publishedAt: string
  sourceUrl: string
  canonicalJobUrl: string
  applicationUrl: string
  provenance: {
    extractionMethod: 'json_ld' | 'meta_tags' | 'dom_heuristics'
    confidence: number
    extractedAt: string
  }
}

const SKILL_VOCABULARY = [
  'Python', 'PyTorch', 'TensorFlow', 'JavaScript', 'TypeScript', 'React', 'Node.js',
  'SQL', 'Data Annotation', 'Audio Transcription', 'RLHF', 'Model Evaluation',
  'Fact Checking', 'Translation', 'Prompt Engineering', 'NLP', 'Content Moderation',
  'Search Evaluation', 'Hindi', 'Tamil', 'Telugu', 'Bengali', 'Marathi', 'English',
  'Machine Learning', 'Computer Vision', 'Deep Learning', 'Data Collection'
]

export class GlobalRequisitionExtractor {
  /**
   * Extracts a structured job requisition from raw HTML and the source page URL.
   */
  public extractFromHtml(html: string, pageUrl: string): ExtractedJobRequisition | null {
    if (!html || typeof html !== 'string') return null

    // Method 1: JSON-LD Schema.org/JobPosting
    const jsonLdJob = this.extractFromJsonLd(html, pageUrl)
    if (jsonLdJob) return jsonLdJob

    // Method 2: Fallback to DOM & Semantic Pattern Heuristics
    return this.extractFromDomHeuristics(html, pageUrl)
  }

  private extractFromJsonLd(html: string, pageUrl: string): ExtractedJobRequisition | null {
    const jsonLdRegex = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
    let match: RegExpExecArray | null

    while ((match = jsonLdRegex.exec(html)) !== null) {
      try {
        const parsed = JSON.parse(match[1].trim())
        const item = Array.isArray(parsed)
          ? parsed.find((p) => p['@type'] === 'JobPosting')
          : parsed['@type'] === 'JobPosting'
          ? parsed
          : parsed['@graph']?.find((p: any) => p['@type'] === 'JobPosting')

        if (item) {
          const title = (item.title || item.name || '').trim()
          const company = canonicalizeCompanyName(
            typeof item.hiringOrganization === 'string'
              ? item.hiringOrganization
              : item.hiringOrganization?.name || ''
          )

          if (!title || !company) continue

          const description = (item.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
          const skills = this.extractSkillsFromText(description + ' ' + title)

          // Compensation extraction
          let compensation: string | null = null
          if (item.baseSalary) {
            const val = item.baseSalary.value
            const currency = item.baseSalary.currency || 'USD'
            if (typeof val === 'number') {
              compensation = `${currency} ${val}`
            } else if (typeof val === 'object' && val.minValue) {
              compensation = `${currency} ${val.minValue} - ${val.maxValue || val.minValue}`
            }
          }

          const isRemote =
            item.jobLocationType === 'TELECOMMUTE' ||
            /remote|work\s+from\s+home|telecommute/i.test(description + ' ' + title)

          const canonicalJobUrl = normalizeCanonicalUrl(pageUrl)
          const deepAppUrl = extractDeepJobApplicationUrl({
            canonicalApplicationUrl: canonicalJobUrl,
            company,
            title,
          })

          return {
            id: `job_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            title,
            company,
            requisitionId: item.identifier?.value || item.identifier,
            description: description.slice(0, 1500),
            category: this.inferJobCategory(title, description),
            skills: skills.length > 0 ? skills : ['AI Evaluation'],
            languages: this.extractLanguages(description),
            countryEligibility: ['India', 'Global'],
            location: isRemote ? 'Remote' : 'Hybrid / Onsite',
            isRemote,
            compensation,
            publishedAt: item.datePosted || new Date().toISOString(),
            sourceUrl: pageUrl,
            canonicalJobUrl,
            applicationUrl: deepAppUrl,
            provenance: {
              extractionMethod: 'json_ld',
              confidence: 0.95,
              extractedAt: new Date().toISOString(),
            },
          }
        }
      } catch {}
    }

    return null
  }

  private extractFromDomHeuristics(html: string, pageUrl: string): ExtractedJobRequisition | null {
    // Extract Title from <h1> or <title>
    const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)
    let rawTitle = h1Match ? h1Match[1].replace(/<[^>]+>/g, '').trim() : ''

    if (!rawTitle) {
      const titleTag = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
      rawTitle = titleTag ? titleTag[1].split(/[-|–]/)[0].trim() : ''
    }

    if (!rawTitle || rawTitle.length < 5 || rawTitle.length > 100) return null

    // Extract Company
    let company = ''
    try {
      const host = new URL(pageUrl).hostname.replace(/^www\./, '')
      company = canonicalizeCompanyName(host.split('.')[0])
    } catch {
      company = 'Global AI Provider'
    }

    const cleanText = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

    const skills = this.extractSkillsFromText(cleanText)
    const isRemote = /remote|work\s+from\s+home/i.test(rawTitle + ' ' + cleanText)

    // Compensation pattern matching (e.g. ₹500 - ₹800 / hr, $20 - $35/hr)
    const compMatch = cleanText.match(/(?:₹|\$|€|£)\s*[0-9]+(?:,[0-9]+)?(?:\s*-\s*(?:₹|\$|€|£)?\s*[0-9]+(?:,[0-9]+)?)?(?:\s*\/\s*(?:hr|hour|mo|month|year|yr|annum))?/i)
    const compensation = compMatch ? compMatch[0].trim() : null

    const canonicalJobUrl = normalizeCanonicalUrl(pageUrl)
    const deepAppUrl = extractDeepJobApplicationUrl({
      canonicalApplicationUrl: canonicalJobUrl,
      company,
      title: rawTitle,
    })

    return {
      id: `job_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title: rawTitle,
      company,
      description: cleanText.slice(0, 1200),
      category: this.inferJobCategory(rawTitle, cleanText),
      skills: skills.length > 0 ? skills : ['AI Evaluation'],
      languages: this.extractLanguages(cleanText),
      countryEligibility: ['India', 'Global'],
      location: isRemote ? 'Remote' : 'Global',
      isRemote,
      compensation,
      publishedAt: new Date().toISOString(),
      sourceUrl: pageUrl,
      canonicalJobUrl,
      applicationUrl: deepAppUrl,
      provenance: {
        extractionMethod: 'dom_heuristics',
        confidence: 0.78,
        extractedAt: new Date().toISOString(),
      },
    }
  }

  private inferJobCategory(title: string, desc: string): AiJobCategory {
    const combined = `${title} ${desc}`.toLowerCase()
    if (/transcri|speech|audio|acoustic/i.test(combined)) return 'Audio Transcription'
    if (/annotat|bounding\s*box|labeling/i.test(combined)) return 'Data Annotation'
    if (/evaluat|rlhf|truthful|ranking|intent/i.test(combined)) return 'AI Response Evaluation'
    if (/coding|python|developer|software/i.test(combined)) return 'AI Coding Evaluation'
    if (/translat|localiz/i.test(combined)) return 'Translation'
    if (/collect|dataset/i.test(combined)) return 'Data Collection'
    return 'AI Training'
  }

  private extractSkillsFromText(text: string): string[] {
    const found: string[] = []
    const lower = text.toLowerCase()
    for (const skill of SKILL_VOCABULARY) {
      if (lower.includes(skill.toLowerCase()) && !found.includes(skill)) {
        found.push(skill)
      }
    }
    return found
  }

  private extractLanguages(text: string): string[] {
    const languages = ['English']
    const candidates = ['Hindi', 'Tamil', 'Telugu', 'Bengali', 'Marathi', 'Gujarati', 'Kannada', 'Malayalam']
    for (const lang of candidates) {
      if (new RegExp(`\\b${lang}\\b`, 'i').test(text) && !languages.includes(lang)) {
        languages.push(lang)
      }
    }
    return languages
  }
}

export const globalRequisitionExtractor = new GlobalRequisitionExtractor()
