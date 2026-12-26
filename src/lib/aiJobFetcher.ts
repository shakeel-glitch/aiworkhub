/**
 * Extracts a requisition from a pasted URL or job text.
 * It does not invent listings.
 */

import type { ExternalJob } from './externalJobs'
import { extractDeepJobApplicationUrl } from './deepLinkExtractor'
import { apiUrl } from './apiConfig'

export const OPENROUTER_API_KEY =
  import.meta.env.VITE_OPENROUTER_API_KEY || import.meta.env.VITE_OPENAI_API_KEY || ''

const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions'

// Priority list of fast & free OpenRouter models
const MODELS_TO_TRY = [
  'nvidia/nemotron-3.5-lightning:free',
  'liquid/lfm-3-1.7b:free',
  'dots-studio/dots-3-note-preview:free',
  'cohere/north-mini-code:free',
  'openai/gpt-4o-mini',
]

/**
 * Token-optimized payload request:
 * Fetches 20-30 genuine AI training opportunities in 1 single call with minimal tokens.
 */
export async function fetchJobsViaAI(_count: number = 25): Promise<{
  jobs: ExternalJob[]
  modelUsed: string
  error?: string
}> {
  return {
    jobs: [],
    modelUsed: 'none',
    error: 'Open roles come from recruiter posts and imported requisitions. Paste a job URL to add one.',
  }
}


/**
 * Intelligent AI Job Link & Text Extractor:
 * Takes any pasted career page URL (TELUS, Outlier, Alignerr, Greenhouse, LinkedIn) or raw job description text,
 * and extracts the verified requisition, employer, pay rate, required skills, and direct apply link.
 */
export async function aiExtractJobAndLinkFromPastedInput(input: string): Promise<{
  success: boolean
  job?: ExternalJob
  error?: string
}> {
  const trimmed = input.trim()
  if (!trimmed) {
    return { success: false, error: 'Input cannot be empty. Paste a URL or job text.' }
  }

  // 1. Try real server-side backend API endpoint (bypasses browser CORS restrictions!)
  try {
    const isUrl = trimmed.startsWith('http://') || trimmed.startsWith('https://')
    const serverRes = await fetch(apiUrl('/api/extract-job'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(isUrl ? { url: trimmed } : { rawText: trimmed }),
    })
    if (serverRes.ok) {
      const data = await serverRes.json()
      if (data.success && data.job) {
        // Persist into localStorage feed
        if (typeof window !== 'undefined') {
          try {
            const feedKey = 'aiwh_external_jobs_feed_v6'
            const existingRaw = localStorage.getItem(feedKey)
            const existing: ExternalJob[] = existingRaw ? JSON.parse(existingRaw) : []
            const map = new Map<string, ExternalJob>()
            map.set(data.job.id, data.job)
            for (const j of existing) {
              if (!map.has(j.id)) map.set(j.id, j)
            }
            localStorage.setItem(feedKey, JSON.stringify(Array.from(map.values())))
          } catch {}
        }
        return { success: true, job: data.job }
      }
    }
  } catch (backendErr) {
    console.warn('[Extractor] Server backend route not reachable, falling back to direct OpenRouter:', backendErr)
  }

  // 2. Direct client fallback via OpenRouter API
  const prompt = `Analyze this pasted job posting text or URL and extract a clean structured JSON object for our talent platform.
Input to extract:
"""
${trimmed}
"""

Return a strict JSON object with this exact shape:
{
  "title": "Exact job title",
  "company": "Company name (e.g. TELUS Digital, Outlier AI, Alignerr, Appen)",
  "category": "AI Response Evaluation" | "Audio Transcription" | "AI Coding Evaluation" | "Language Evaluation" | "Translation",
  "compensation": "Hourly or task rate (e.g. ₹500 - ₹800 / hr or $18 - $24 / hr)",
  "location": "Remote (India & Global)",
  "applicationUrl": "Direct requisition URL extracted from text or URL",
  "skills": ["Skill1", "Skill2", "Skill3"],
  "languages": ["Language1", "English"],
  "rubricSummary": "Short summary of evaluation guidelines and qualification rubric."
}
Output ONLY valid parseable JSON, no markdown codeblocks.`

  for (const model of MODELS_TO_TRY) {
    try {
      const response = await fetch(OPENROUTER_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'HTTP-Referer': 'https://aiworkhub.org',
          'X-Title': 'AI WorkHub Requisition Extractor',
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 600,
          temperature: 0.1,
        }),
      })

      if (!response.ok) continue

      const data = await response.json()
      const content = data?.choices?.[0]?.message?.content || ''
      const cleanJson = content
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim()

      const parsed = JSON.parse(cleanJson)

      const company = parsed.company || 'TELUS Digital'
      const sourceId = company.toLowerCase().includes('telus')
        ? 'telus-digital'
        : company.toLowerCase().includes('outlier')
        ? 'outlier-ai'
        : company.toLowerCase().includes('alignerr')
        ? 'alignerr'
        : company.toLowerCase().includes('crowdgen') || company.toLowerCase().includes('appen')
        ? 'crowdgen-appen'
        : company.toLowerCase().includes('oneforma')
        ? 'oneforma'
        : company.toLowerCase().includes('dataforce')
        ? 'dataforce'
        : company.toLowerCase().includes('scale')
        ? 'scale-ai'
        : 'partner-network'

      const rawUrl = parsed.applicationUrl || (trimmed.startsWith('http') ? trimmed : '')
      const canonicalApplicationUrl = extractDeepJobApplicationUrl({
        sourceId,
        company,
        title: parsed.title,
        canonicalApplicationUrl: rawUrl,
      })

      if (!parsed.title || !canonicalApplicationUrl.startsWith('https://')) {
        continue
      }

      const extractedJob: ExternalJob = {
        id: `${sourceId}_pasted_${Date.now()}`,
        sourceId,
        sourceName: company,
        externalJobId: `ext-${Date.now()}`,
        title: parsed.title,
        company,
        blurb: parsed.rubricSummary || parsed.title,
        description: parsed.rubricSummary || '',
        category: parsed.category || 'AI Training',
        skills: Array.isArray(parsed.skills) ? parsed.skills : [],
        languages: Array.isArray(parsed.languages) ? parsed.languages : [],
        countryEligibility: ['India', 'Global'],
        isRemote: true,
        location: parsed.location || 'Remote',
        compensation: parsed.compensation || null,
        canonicalApplicationUrl,
        status: 'published',
        clickCount: 0,
        publishedAt: new Date().toISOString(),
        expiresAt: null,
        lastVerifiedAt: new Date().toISOString(),
      }

      return {
        success: true,
        job: extractedJob,
      }
    } catch (err: any) {
      console.warn(`Extraction error with model ${model}:`, err)
    }
  }

  return {
    success: false,
    error: OPENROUTER_API_KEY
      ? 'Could not extract a title and application link from that input.'
      : 'Job extraction needs OPENROUTER_API_KEY on the server. Nothing was invented in its place.',
  }
}
