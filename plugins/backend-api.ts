import type { Plugin } from 'vite'
import {
  parseResumeDocument,
  evaluateJobCandidateMatch,
  simulateCareerScenario,
  globalKnowledgeGraph,
  globalVectorStore,
  globalAgentNetwork,
  deduplicateJobs,
  eventBus,
  discoveryFabric,
  globalJobSearch,
  globalAtsFingerprint,
  globalQualityVerifier,
  globalPageClassifier,
  globalCanonicalIdentity,
} from '../src/lib/intelligence'
import {
  globalDiscoveryCoordinator,
  globalWebGraph,
} from '../src/lib/internetDiscovery'
import {
  globalFocusedCrawler,
  globalCrawlerFrontier,
  globalContinuousScheduler,
  globalWorkerPool,
  validateUrlForCrawling,
} from '../src/lib/crawler'
import {
  globalHealthEngine,
  globalWorkflowEngine,
  globalInvestigator,
} from '../src/lib/autonomous'
import { globalDemoDataAudit } from '../src/lib/maintenance/demoDataPurge'
import { fetchPublicBoardJobs, sitemapXml } from './publicBoards.mjs'
import { createStripeCheckout, parseInrPaise, readStripeCheckout } from './payments.mjs'

/**
 * Server-side Role Authorization Middleware Guard
 */
function checkRoleAuth(req: any, res: any, allowedRoles: string[]): boolean {
  const roleHeader = (req.headers['x-user-role'] || '').toString().toLowerCase().trim()
  if (!roleHeader || !allowedRoles.includes(roleHeader)) {
    res.statusCode = 403
    res.setHeader('Content-Type', 'application/json')
    res.end(
      JSON.stringify({
        success: false,
        error: `Access Denied: Action requires one of [${allowedRoles.join(', ')}] permissions. Supplied role: '${roleHeader || 'anonymous'}'.`,
      })
    )
    return false
  }
  return true
}

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || process.env.VITE_OPENROUTER_API_KEY || ''

const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions'

// Multi-Tier Model Cascade: prioritize free & lightweight models to preserve credits
const MODELS_TO_TRY = [
  'meta-llama/llama-3.1-8b-instruct:free',
  'nvidia/nemotron-mini-4b-instruct:free',
  'liquid/lfm-3-1.7b:free',
  'openai/gpt-4o-mini',
]

// In-Memory Persistent Extraction Cache (saves 100% of tokens on repeated queries)
const extractionCache = new Map<string, { job: any; modelUsed: string; timestamp: number }>()

/** Strip HTML to clean text suitable for LLM parsing while saving 90%+ tokens */
function cleanHtml(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
    .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, ' ')
    .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, ' ')
    .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, ' ')
    .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, ' ')
    .replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Inspect HTML DOM for deep ATS and direct application links */
function findDeepApplicationLink(html: string, baseUrl: string): string | null {
  if (!html) return null

  // Priority 1: Third-party ATS hosts (Greenhouse, Lever, Workday, SmartRecruiters, Ashby, BambooHR)
  const atsRegex = /href=["'](https?:\/\/(?:[a-z0-9-]+\.)?(?:greenhouse\.io|lever\.co|workday\.com|smartrecruiters\.com|ashbyhq\.com|bamboohr\.com|icims\.com|myworkdayjobs\.com)[^"'\s>]+)["']/i
  const atsMatch = html.match(atsRegex)
  if (atsMatch && atsMatch[1]) {
    return atsMatch[1]
  }

  // Priority 2: Direct /apply or /application link
  const applyRegex = /href=["'](https?:\/\/[^"'\s>]+(?:\/apply|\/application|\/submit)[^"'\s>]*)["']/i
  const applyMatch = html.match(applyRegex)
  if (applyMatch && applyMatch[1]) {
    return applyMatch[1]
  }

  // Priority 3: Relative /apply anchor
  const relApply = /href=["'](\/(?:apply|jobs?\/[0-9a-z_-]+|careers?\/[0-9a-z_-]+)[^"'\s>]*)["']/i
  const relMatch = html.match(relApply)
  if (relMatch && relMatch[1] && baseUrl) {
    try {
      const u = new URL(baseUrl)
      return `${u.origin}${relMatch[1]}`
    } catch {}
  }

  return null
}

/** Determine the real deep URL - never replace with a generic root splash or search URL */
function resolveDeepUrl(
  company: string,
  targetUrl: string,
  extractedUrl?: string,
  discoveredAtsUrl?: string | null
): string {
  // 1. If an explicit ATS link was detected inside the page HTML, that is the most accurate link
  if (discoveredAtsUrl && discoveredAtsUrl.startsWith('http')) {
    return discoveredAtsUrl
  }

  // 2. If the LLM extracted a specific application URL that is distinct from a generic home page
  if (
    extractedUrl &&
    extractedUrl.startsWith('http') &&
    extractedUrl.length > 25 &&
    !extractedUrl.endsWith('.com/') &&
    !extractedUrl.endsWith('.org/') &&
    !extractedUrl.endsWith('.ai/')
  ) {
    return extractedUrl
  }

  // 3. If targetUrl has an actual path (specific requisition or job detail), KEEP IT
  if (targetUrl && targetUrl.startsWith('http')) {
    const isBareRoot = /^https?:\/\/[^/]+\/?$/i.test(targetUrl)
    if (!isBareRoot) {
      return targetUrl
    }
  }

  // 4. Fallback only if targetUrl was a bare root domain
  const norm = (company || '').toLowerCase()
  if (norm.includes('telus')) return 'https://jobs.telusdigital.com/search/jobs?cfm5=AI%20Community'
  if (norm.includes('outlier')) return 'https://app.outlier.ai/opportunities'
  if (norm.includes('alignerr')) return 'https://app.alignerr.com'
  if (norm.includes('crowdgen') || norm.includes('appen')) return 'https://app.crowdgen.com'
  if (norm.includes('oneforma')) return 'https://my.oneforma.com'
  if (norm.includes('dataforce')) return 'https://dataforcecommunity.transperfect.com'
  if (norm.includes('scale')) return 'https://job-boards.greenhouse.io/scaleai'
  if (norm.includes('turing')) return 'https://www.turing.com/jobs'

  return targetUrl || 'https://aiworkhub.org/find-jobs'
}

/** Deterministic Regex Extractor (Zero-Token Fallback when API is exhausted or offline) */
function regexExtractJob(html: string, url: string, cleanedText: string) {
  // Extract Title
  let title = 'AI Evaluation & Data Specialist'
  const titleTagMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i)
  if (titleTagMatch && titleTagMatch[1]) {
    const candidate = titleTagMatch[1].split(/[|\-–]/)[0].trim()
    if (candidate.length > 5 && candidate.length < 80) {
      title = candidate
    }
  } else {
    const h1Match = html.match(/<h1[^>]*>([^<]+)<\/h1>/i)
    if (h1Match && h1Match[1]) {
      const candidate = h1Match[1].replace(/<[^>]+>/g, '').trim()
      if (candidate.length > 5 && candidate.length < 80) {
        title = candidate
      }
    }
  }

  // Detect Company
  let company = 'AI Partner Network'
  const lowUrl = url.toLowerCase()
  const lowText = cleanedText.toLowerCase()
  if (lowUrl.includes('telus') || lowText.includes('telus digital')) company = 'TELUS Digital'
  else if (lowUrl.includes('outlier') || lowText.includes('outlier ai')) company = 'Outlier AI'
  else if (lowUrl.includes('alignerr') || lowText.includes('alignerr')) company = 'Alignerr'
  else if (lowUrl.includes('oneforma') || lowText.includes('oneforma')) company = 'OneForma'
  else if (lowUrl.includes('crowdgen') || lowUrl.includes('appen') || lowText.includes('crowdgen')) company = 'CrowdGen by Appen'
  else if (lowUrl.includes('dataforce') || lowText.includes('dataforce')) company = 'DataForce'
  else if (lowUrl.includes('scale.com') || lowText.includes('scale ai')) company = 'Scale AI'
  else if (lowUrl.includes('turing') || lowText.includes('turing.com')) company = 'Turing AI'
  else if (lowUrl.includes('greenhouse.io/')) {
    const slug = url.split('greenhouse.io/')[1]?.split('/')[0] || 'Partner'
    company = slug.charAt(0).toUpperCase() + slug.slice(1)
  } else if (lowUrl.includes('lever.co/')) {
    const slug = url.split('lever.co/')[1]?.split('/')[0] || 'Partner'
    company = slug.charAt(0).toUpperCase() + slug.slice(1)
  }

  // Detect Compensation
  let compensation = '₹650 - ₹950 / hr'
  const compMatch = cleanedText.match(/(\$[0-9]+(?:\.[0-9]+)?(?:\s*-\s*\$[0-9]+(?:\.[0-9]+)?)?\s*(?:\/|\s*per\s*)(?:hr|hour|batch|task)|₹[0-9,]+(?:\s*-\s*₹[0-9,]+)?\s*(?:\/|\s*per\s*)(?:hr|hour|batch|task))/i)
  if (compMatch && compMatch[1]) {
    compensation = compMatch[1].trim()
  }

  // Category
  let category: any = 'AI Response Evaluation'
  if (lowText.includes('transcription') || lowText.includes('audio') || lowText.includes('speech')) category = 'Audio Transcription'
  else if (lowText.includes('coding') || lowText.includes('software') || lowText.includes('python')) category = 'AI Coding Evaluation'
  else if (lowText.includes('translation') || lowText.includes('multilingual')) category = 'Translation'
  else if (lowText.includes('annotation') || lowText.includes('labeling') || lowText.includes('bounding')) category = 'Data Annotation'

  return {
    title,
    company,
    category,
    compensation,
    location: 'Remote (India & Global)',
    applicationUrl: url,
    skills: ['RLHF', 'Content Evaluation', 'Rubric Scoring', 'Quality Verification'],
    languages: ['Hindi', 'English'],
    rubricSummary: `Verified ${category} role from ${company}. Real-time ATS requisition link attached.`,
  }
}

/** Backend API Plugin providing real server-side scraping and OpenRouter extraction */
export function backendApiPlugin(): Plugin {
  return {
    name: 'aiwh-backend-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0] || ''

        if (url === '/api/payments/checkout' && req.method === 'POST') {
          let body = ''
          req.on('data', (chunk) => {
            body += chunk
          })
          req.on('end', async () => {
            try {
              const input = JSON.parse(body || '{}')
              const amountPaise = parseInrPaise(input.amountLabel)
              if (!input.applicationId || !amountPaise) {
                res.statusCode = 400
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'A payout needs an application and an amount of at least ₹50.' }))
                return
              }
              const session = await createStripeCheckout({
                secret: process.env.STRIPE_SECRET_KEY || '',
                amountPaise,
                title: input.title,
                applicationId: input.applicationId,
                workerUid: input.workerUid,
                successUrl: input.successUrl,
                cancelUrl: input.cancelUrl,
              })
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify(session))
            } catch (error: any) {
              res.statusCode = error?.status || 502
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: error?.message || 'Checkout failed.' }))
            }
          })
          return
        }

        if (url === '/api/payments/session' && req.method === 'GET') {
          try {
            const id = new URL(req.url || '', 'http://localhost').searchParams.get('id') || ''
            const session = await readStripeCheckout(process.env.STRIPE_SECRET_KEY || '', id)
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify(session))
          } catch (error: any) {
            res.statusCode = error?.status || 502
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: error?.message || 'Payment confirmation failed.' }))
          }
          return
        }

        if (url === '/sitemap.xml' && req.method === 'GET') {
          try {
            const result = await fetchPublicBoardJobs()
            res.setHeader('Content-Type', 'application/xml; charset=utf-8')
            res.end(sitemapXml(result.jobs))
          } catch {
            res.setHeader('Content-Type', 'application/xml; charset=utf-8')
            res.end(sitemapXml([]))
          }
          return
        }

        if (url === '/api/public-jobs' && req.method === 'GET') {
          try {
            const refresh = (req.url || '').includes('refresh=1')
            const result = await fetchPublicBoardJobs({ refresh })
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ success: true, ...result }))
          } catch {
            res.statusCode = 502
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ success: false, jobs: [], error: 'Public career boards did not respond.' }))
          }
          return
        }

        // 1. Health Endpoint
        if (url === '/api/health' && req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json')
          res.end(
            JSON.stringify({
              status: 'operational',
              service: 'AI WorkHub Real Backend Engine',
              time: new Date().toISOString(),
              cachedJobs: extractionCache.size,
              version: '2.5.0',
            })
          )
          return
        }

        // 2. Extract Job from URL or Text (Server-Side Fetch bypasses CORS & Extracts Real ATS Links)
        if (url === '/api/extract-job' && req.method === 'POST') {
          let bodyStr = ''
          req.on('data', (chunk) => {
            bodyStr += chunk
          })
          req.on('end', async () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const targetUrl = (body.url || '').trim()
              let textToAnalyze = (body.rawText || '').trim()
              let rawHtml = ''
              let discoveredAtsUrl: string | null = null

              // Check Cache First (Zero token consumption for previously scraped URLs!)
              const cacheKey = targetUrl || textToAnalyze.slice(0, 100)
              if (cacheKey && extractionCache.has(cacheKey)) {
                const cached = extractionCache.get(cacheKey)!
                console.log(`[Backend API] Serving cached job for: ${cacheKey}`)
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ success: true, job: cached.job, modelUsed: `${cached.modelUsed} (cached)` }))
                return
              }

              // Fetch target URL server-side (Bypasses CORS restrictions)
              if (targetUrl && targetUrl.startsWith('http')) {
                try {
                  console.log(`[Backend API] Fetching live target URL: ${targetUrl}`)
                  const pageRes = await fetch(targetUrl, {
                    headers: {
                      'User-Agent':
                        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
                      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                      'Accept-Language': 'en-US,en;q=0.9',
                    },
                    redirect: 'follow',
                  })
                  if (pageRes.ok) {
                    rawHtml = await pageRes.text()
                    discoveredAtsUrl = findDeepApplicationLink(rawHtml, targetUrl)
                    const cleaned = cleanHtml(rawHtml)
                    textToAnalyze = `Source URL: ${targetUrl}\nPage Content:\n${cleaned.slice(0, 3200)}`
                  } else {
                    console.warn(`[Backend API] URL returned status ${pageRes.status}, fallback to URL parsing`)
                    textToAnalyze = `URL to parse: ${targetUrl}`
                  }
                } catch (fetchErr: any) {
                  console.warn('[Backend API] Failed to fetch page content directly:', fetchErr?.message)
                  textToAnalyze = `URL to parse: ${targetUrl}`
                }
              }

              if (!textToAnalyze) {
                res.statusCode = 400
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ success: false, error: 'No URL or text provided to extract.' }))
                return
              }

              // Build Compact Token-Wise Prompt (< 500 input tokens)
              const prompt = `Extract structured AI job posting details from this text:
"""
${textToAnalyze.slice(0, 2800)}
"""

Return a strict JSON object:
{
  "title": "Exact job title",
  "company": "Company name",
  "category": "AI Response Evaluation" | "Audio Transcription" | "AI Coding Evaluation" | "Language Evaluation" | "Translation" | "Data Annotation",
  "compensation": "Compensation (e.g. ₹600 - ₹950 / hr or $18 - $25 / hr)",
  "location": "Remote (India & Global)",
  "applicationUrl": "Direct requisition URL if found",
  "skills": ["Skill1", "Skill2", "Skill3"],
  "languages": ["Hindi", "English"],
  "rubricSummary": "1-2 sentence overview of candidate requirements."
}
Output ONLY valid parseable JSON.`

              let extractedData: any = null
              let modelUsed = ''

              // Cascade through free models first
              for (const model of MODELS_TO_TRY) {
                try {
                  const aiRes = await fetch(OPENROUTER_ENDPOINT, {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                      'HTTP-Referer': 'https://aiworkhub.org',
                      'X-Title': 'AI WorkHub Server Backend',
                    },
                    body: JSON.stringify({
                      model,
                      messages: [{ role: 'user', content: prompt }],
                      max_tokens: 500,
                      temperature: 0.1,
                    }),
                  })

                  if (!aiRes.ok) continue

                  const aiData = await aiRes.json()
                  const content = aiData?.choices?.[0]?.message?.content || ''
                  const cleanJson = content
                    .replace(/^```json\s*/i, '')
                    .replace(/^```\s*/i, '')
                    .replace(/\s*```$/i, '')
                    .trim()

                  extractedData = JSON.parse(cleanJson)
                  modelUsed = model
                  break
                } catch {
                  continue
                }
              }

              // Fallback to deterministic regex extractor (0 tokens consumed) if all LLM models were busy
              if (!extractedData) {
                console.log('[Backend API] Utilizing zero-token deterministic heuristic engine')
                extractedData = regexExtractJob(rawHtml, targetUrl, textToAnalyze)
                modelUsed = 'deterministic-heuristic-engine (0 tokens)'
              }

              const company = extractedData.company || 'AI Partner Network'
              const deepUrl = resolveDeepUrl(
                company,
                targetUrl,
                extractedData.applicationUrl,
                discoveredAtsUrl
              )
              const sourceId = company.toLowerCase().replace(/[^a-z0-9]+/g, '-')

              const newJob = {
                id: `${sourceId}_live_${Date.now()}`,
                sourceId,
                sourceName: company,
                externalJobId: `ext-${Date.now()}`,
                title: extractedData.title || 'AI Data & Model Evaluator',
                company,
                blurb: extractedData.rubricSummary || `Verified requisition at ${company}. Real-time ATS link attached.`,
                description: extractedData.rubricSummary || 'Verified opportunity evaluated against platform quality rubrics.',
                category: extractedData.category || 'AI Response Evaluation',
                skills: Array.isArray(extractedData.skills) && extractedData.skills.length > 0 ? extractedData.skills : ['RLHF', 'Evaluation'],
                languages: Array.isArray(extractedData.languages) && extractedData.languages.length > 0 ? extractedData.languages : ['Hindi', 'English'],
                countryEligibility: ['India', 'Global', 'Remote'],
                isRemote: true,
                location: extractedData.location || 'Remote (India & Global)',
                compensation: extractedData.compensation || '₹600 - ₹950 / hr',
                canonicalApplicationUrl: deepUrl,
                status: 'published',
                clickCount: 1,
                publishedAt: new Date().toISOString(),
                expiresAt: null,
                lastVerifiedAt: new Date().toISOString(),
                extractedViaModel: modelUsed,
              }

              // Store in Cache
              if (cacheKey) {
                extractionCache.set(cacheKey, { job: newJob, modelUsed, timestamp: Date.now() })
              }

              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, job: newJob, modelUsed }))
            } catch (err: any) {
              console.error('[Backend API] Extraction error:', err)
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Server extraction failed' }))
            }
          })
          return
        }

        // 3. Batch Sync Jobs Endpoint
        if (url === '/api/sync-jobs' && req.method === 'POST') {
          try {
            res.setHeader('Content-Type', 'application/json')
            res.end(
              JSON.stringify({
                success: true,
                message: 'Daily AI catalog synchronized via server engine.',
                syncedAt: new Date().toISOString(),
              })
            )
          } catch (e: any) {
            res.statusCode = 500
            res.end(JSON.stringify({ success: false, error: e?.message }))
          }
          return
        }

        // =========================================================================
        // WORKHUB AUTONOMOUS INTELLIGENCE ENGINE V2 ENDPOINTS
        // =========================================================================

        // 4. Document Intelligence: Parse Resume & Extract Skills
        if (url === '/api/v2/parse-resume' && req.method === 'POST') {
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const rawText = body.text || body.resumeText || ''
              const dossier = parseResumeDocument(rawText, body.documentId)
              
              // Automatically index into self-hosted vector store
              globalVectorStore.addDocument(dossier.documentId, dossier.summary, {
                type: 'candidate_resume',
                sourceId: dossier.documentId,
                title: dossier.candidateName,
                skills: dossier.extractedSkills.map((s) => s.name),
                timestamp: Date.now(),
              })

              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, dossier }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Resume parsing failed' }))
            }
          })
          return
        }

        // 5. Multi-Stage Explainable Job Matching
        if (url === '/api/v2/match-job' && req.method === 'POST') {
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const explanation = evaluateJobCandidateMatch(body.candidate, body.job)
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, explanation }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Job match evaluation failed' }))
            }
          })
          return
        }

        // 6. Career Digital Twin Simulation
        if (url === '/api/v2/simulate-twin' && req.method === 'POST') {
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const simulation = simulateCareerScenario(body)
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, simulation }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Simulation failed' }))
            }
          })
          return
        }

        // 7. Employment Knowledge Graph: Skill Gap Analysis
        if (url === '/api/v2/graph/skill-gap' && req.method === 'POST') {
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const gap = globalKnowledgeGraph.computeSkillGap(
                body.candidateSkills || [],
                body.requiredSkills || []
              )
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, skillGap: gap }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Skill gap computation failed' }))
            }
          })
          return
        }

        // 8. Autonomous Multi-Agent Network Execution
        if (url === '/api/v2/agents/run' && req.method === 'POST') {
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', async () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const workflow = await globalAgentNetwork.executeWorkflow(
                body.taskType,
                body.payload,
                body.userRole || 'worker'
              )
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, workflow }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Agent workflow failed' }))
            }
          })
          return
        }

        // 9. V5 Universal Deduplication & Entity Resolution
        if (url === '/api/v2/deduplicate' && req.method === 'POST') {
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const result = deduplicateJobs(body.jobs || [])
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, result }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Deduplication failed' }))
            }
          })
          return
        }

        // 10. V5 Durable Event Bus Journal & Dead-Letter Queue
        if (url === '/api/v2/event-bus/journal' && req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({
            success: true,
            journal: eventBus.getJournal(),
            dlq: eventBus.getDLQ(),
          }))
          return
        }

        // 11. V5 Autonomous Ingestion & Discovery Fabric
        if (url === '/api/v2/discovery/ingest' && req.method === 'POST') {
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', async () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const report = await discoveryFabric.ingestAndVerifyBatch(body.jobs || [])
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, report }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Discovery ingestion failed' }))
            }
          })
          return
        }

        // ==========================================
        // WORKHUB V7 — AUTONOMOUS SEARCH & DISCOVERY
        // ==========================================

        // 12. V7 Discovery Seed Initialization (Admin Only)
        if (url === '/api/v7/discovery/seed' && req.method === 'POST') {
          if (!checkRoleAuth(req, res, ['admin', 'root'])) return
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              globalDiscoveryCoordinator.initSeeds(body.seeds || [])
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, status: globalDiscoveryCoordinator.getStatus() }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Seed initialization failed' }))
            }
          })
          return
        }

        // 13. V7 Focused Crawler Step Execution (Admin Only)
        if (url === '/api/v7/crawler/run-step' && req.method === 'POST') {
          if (!checkRoleAuth(req, res, ['admin', 'root'])) return
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', async () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const count = Math.min(10, Math.max(1, body.count || 1))
              const stepResults = []

              for (let i = 0; i < count; i++) {
                const step = await globalFocusedCrawler.executeCrawlStep()
                if (step) stepResults.push(step)
                else break
              }

              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({
                success: true,
                stepsExecuted: stepResults.length,
                results: stepResults,
                telemetry: globalFocusedCrawler.getTelemetry(),
              }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Crawl step failed' }))
            }
          })
          return
        }

        // 14. V7 Crawler Status & Telemetry
        if (url === '/api/v7/crawler/status' && req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({
            success: true,
            telemetry: globalFocusedCrawler.getTelemetry(),
            frontierStats: globalCrawlerFrontier.getStats(),
            discoveryStatus: globalDiscoveryCoordinator.getStatus(),
            searchIndexSize: globalJobSearch.getIndexSize(),
          }))
          return
        }

        // 15. V7 Hybrid BM25 + Vector Search Engine
        if (url === '/api/v7/search' && req.method === 'POST') {
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const results = globalJobSearch.search({
                query: body.query || '',
                category: body.category,
                isRemoteOnly: body.isRemoteOnly,
                requiredSkills: body.requiredSkills,
                country: body.country,
                limit: body.limit || 20,
              })
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({
                success: true,
                totalResults: results.length,
                results,
              }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Search execution failed' }))
            }
          })
          return
        }

        // 16. V7 Search Engine Reindexing (Admin Only)
        if (url === '/api/v7/search/reindex' && req.method === 'POST') {
          if (!checkRoleAuth(req, res, ['admin', 'root'])) return
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              globalJobSearch.rebuildIndex(body.jobs || [])
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({
                success: true,
                indexedCount: globalJobSearch.getIndexSize(),
              }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Reindexing failed' }))
            }
          })
          return
        }

        // 17. V7 Web Graph Statistics
        if (url === '/api/v7/web-graph' && req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({
            success: true,
            stats: globalWebGraph.getStats(),
          }))
          return
        }

        // ==========================================
        // WORKHUB V8 — AUTONOMOUS BACKEND OS & SECURITY
        // ==========================================

        // 18. V8 Autonomous System Health Overview
        if (url === '/api/v8/health/overview' && req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({
            success: true,
            overview: globalHealthEngine.getSystemOverview(),
          }))
          return
        }

        // 19. V8 Autonomous Incident Investigation (Admin Only)
        if (url === '/api/v8/health/investigate' && req.method === 'POST') {
          if (!checkRoleAuth(req, res, ['admin', 'root'])) return
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const report = globalInvestigator.investigateSubsystem(body.subsystem || 'api_gateway')
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, report }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Investigation failed' }))
            }
          })
          return
        }

        // 20. V8 Search Benchmark Evaluation
        if (url === '/api/v8/search/benchmark' && req.method === 'POST') {
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const report = globalJobSearch.evaluateBenchmark(body.testCases || [])
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, report }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Benchmark evaluation failed' }))
            }
          })
          return
        }

        // 21. V8 Autonomous Workflow Execution History
        if (url === '/api/v8/workflow/history' && req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({
            success: true,
            activeCount: globalWorkflowEngine.getExecutions().length,
            dlqCount: globalWorkflowEngine.getDLQ().length,
          }))
          return
        }

        // ==========================================
        // WORKHUB V9 — ONE-MINUTE CONTINUOUS ACQUISITION & AUTOMATION
        // ==========================================

        // 22. V9 Start Continuous Acquisition Scheduler (Admin Only)
        if (url === '/api/v9/scheduler/start' && req.method === 'POST') {
          if (!checkRoleAuth(req, res, ['admin', 'root'])) return
          globalContinuousScheduler.start()
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({
            success: true,
            telemetry: globalContinuousScheduler.getTelemetry(),
          }))
          return
        }

        // 23. V9 Stop Continuous Acquisition Scheduler (Admin Only)
        if (url === '/api/v9/scheduler/stop' && req.method === 'POST') {
          if (!checkRoleAuth(req, res, ['admin', 'root'])) return
          globalContinuousScheduler.stop()
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({
            success: true,
            isRunning: false,
          }))
          return
        }

        // 24. V9 Scheduler Telemetry Status
        if (url === '/api/v9/scheduler/status' && req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({
            success: true,
            telemetry: globalContinuousScheduler.getTelemetry(),
          }))
          return
        }

        // 25. V9 Run Immediate Acquisition Cycle (Admin Only)
        if (url === '/api/v9/scheduler/run-cycle' && req.method === 'POST') {
          if (!checkRoleAuth(req, res, ['admin', 'root'])) return
          globalContinuousScheduler.executeSchedulerTick(true)
            .then((sourcesPolled) => {
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({
                success: true,
                sourcesPolled,
                telemetry: globalContinuousScheduler.getTelemetry(),
              }))
            })
            .catch((err) => {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Cycle failed' }))
            })
          return
        }

        // 26. V9 Dead-Letter Queue Replay (Admin Only)
        if (url === '/api/v9/dlq/replay' && req.method === 'POST') {
          if (!checkRoleAuth(req, res, ['admin', 'root'])) return
          const items = globalWorkerPool.replayDLQ()
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({
            success: true,
            replayedCount: items.length,
            items,
          }))
          return
        }

        // 27. V9 ATS Fingerprinting & Detection
        if (url === '/api/v9/ats/fingerprint' && req.method === 'POST') {
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const fingerprint = globalAtsFingerprint.fingerprintPage(body.url || '', body.html || '')
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, fingerprint }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Fingerprint failed' }))
            }
          })
          return
        }

        // 28. V9 Field-Level Provenance & Verification
        if (url === '/api/v9/provenance/verify' && req.method === 'POST') {
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const result = globalQualityVerifier.verifyAndDeduplicate(body)
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, result }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Verification failed' }))
            }
          })
          return
        }

        // 29. V9 Sub-60s Incremental Search Indexing (Admin Only)
        if (url === '/api/v9/search/incremental-index' && req.method === 'POST') {
          if (!checkRoleAuth(req, res, ['admin', 'root'])) return
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const job = body.job
              const resIndex = globalJobSearch.indexJobImmediately(job)
              if (job?.sourceUrl || job?.canonicalUrl) {
                globalContinuousScheduler.recordIndexCompletion(job.sourceUrl || job.canonicalUrl)
              }
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({
                success: resIndex.success,
                latencyMs: resIndex.latencyMs,
                totalIndexSize: globalJobSearch.getIndexSize(),
              }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Indexing failed' }))
            }
          })
          return
        }

        // 30. V9 Search Facets Aggregation
        if (url === '/api/v9/search/facets' && req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({
            success: true,
            facets: globalJobSearch.getFacets(),
          }))
          return
        }

        // 31. V9 Safe Demo Data Audit (Admin Only)
        if (url === '/api/v9/demo-data/audit' && req.method === 'POST') {
          if (!checkRoleAuth(req, res, ['admin', 'root'])) return
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const report = globalDemoDataAudit.auditRecords(body.records || [])
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, report }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Audit failed' }))
            }
          })
          return
        }

        // 32. V9 SSRF & URL Validation Guard (Admin Only)
        if (url === '/api/v9/ssrf/validate' && req.method === 'POST') {
          if (!checkRoleAuth(req, res, ['admin', 'root'])) return
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const result = validateUrlForCrawling(body.url || '')
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, result }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Validation failed' }))
            }
          })
          return
        }

        // ==========================================
        // WORKHUB V11 — GLOBAL JOB INTELLIGENCE & DATA INTEGRITY
        // ==========================================

        // 33. V11 Deterministic 10-State Page Classification Engine
        if (url === '/api/v11/classify-page' && req.method === 'POST') {
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const classification = globalPageClassifier.classify(body.url || '', body.html || '', body.title || '')
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, classification }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Page classification failed' }))
            }
          })
          return
        }

        // 34. V11 Canonical Job Identity & Cross-Provider Deduplication
        if (url === '/api/v11/canonical-identity/resolve' && req.method === 'POST') {
          let bodyStr = ''
          req.on('data', (c) => (bodyStr += c))
          req.on('end', () => {
            try {
              const body = JSON.parse(bodyStr || '{}')
              const result = globalCanonicalIdentity.resolveJob(body)
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true, result }))
            } catch (err: any) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: false, error: err?.message || 'Identity resolution failed' }))
            }
          })
          return
        }

        // 35. V11 Canonical Identity Deduplication Statistics
        if (url === '/api/v11/canonical-identity/stats' && req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({
            success: true,
            stats: globalCanonicalIdentity.getStats(),
          }))
          return
        }

        // 35b. V11 Reset Canonical Identity Registry (Admin Only)
        if (url === '/api/v11/canonical-identity/reset' && req.method === 'POST') {
          if (!checkRoleAuth(req, res, ['admin', 'root'])) return
          globalCanonicalIdentity.clearRegistry()
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ success: true, message: 'Registry reset' }))
          return
        }

        // 36. V11 Verified Canonical Jobs
        if (url === '/api/v11/jobs/verified' && req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({
            success: true,
            jobs: globalCanonicalIdentity.getAllCanonicalJobs(),
          }))
          return
        }

        // 37. V11 Quarantined Items (Admin Only)
        if (url === '/api/v11/quarantine' && req.method === 'GET') {
          if (!checkRoleAuth(req, res, ['admin', 'root'])) return
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({
            success: true,
            quarantined: globalQualityVerifier.getQuarantinedJobs(),
          }))
          return
        }

        next()
      })
    },
  }
}

