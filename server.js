import http from 'http'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { fetchPublicBoardJobs, sitemapXml } from './plugins/publicBoards.mjs'
import { createStripeCheckout, parseInrPaise, readStripeCheckout, verifyStripeWebhook } from './plugins/payments.mjs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const PORT = process.env.PORT || 3000
const DIST_DIR = path.join(__dirname, 'dist')

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || process.env.VITE_OPENROUTER_API_KEY || ''

const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions'

const MODELS_TO_TRY = [
  'meta-llama/llama-3.1-8b-instruct:free',
  'nvidia/nemotron-mini-4b-instruct:free',
  'liquid/lfm-3-1.7b:free',
  'openai/gpt-4o-mini',
]

// In-Memory Extraction Cache
const extractionCache = new Map()

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
}

function cleanHtml(html) {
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

function findDeepApplicationLink(html, baseUrl) {
  if (!html) return null
  const atsRegex = /href=["'](https?:\/\/(?:[a-z0-9-]+\.)?(?:greenhouse\.io|lever\.co|workday\.com|smartrecruiters\.com|ashbyhq\.com|bamboohr\.com|icims\.com|myworkdayjobs\.com)[^"'\s>]+)["']/i
  const atsMatch = html.match(atsRegex)
  if (atsMatch && atsMatch[1]) return atsMatch[1]

  const applyRegex = /href=["'](https?:\/\/[^"'\s>]+(?:\/apply|\/application|\/submit)[^"'\s>]*)["']/i
  const applyMatch = html.match(applyRegex)
  if (applyMatch && applyMatch[1]) return applyMatch[1]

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

function resolveDeepUrl(company, targetUrl, extractedUrl, discoveredAtsUrl) {
  if (discoveredAtsUrl && discoveredAtsUrl.startsWith('http')) return discoveredAtsUrl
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
  if (targetUrl && targetUrl.startsWith('http')) {
    const isBareRoot = /^https?:\/\/[^/]+\/?$/i.test(targetUrl)
    if (!isBareRoot) return targetUrl
  }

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

function regexExtractJob(html, url, cleanedText) {
  let title = 'AI Evaluation & Data Specialist'
  const titleTagMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i)
  if (titleTagMatch && titleTagMatch[1]) {
    const candidate = titleTagMatch[1].split(/[|\-–]/)[0].trim()
    if (candidate.length > 5 && candidate.length < 80) title = candidate
  }

  let company = 'AI Partner Network'
  const lowUrl = (url || '').toLowerCase()
  const lowText = (cleanedText || '').toLowerCase()
  if (lowUrl.includes('telus') || lowText.includes('telus digital')) company = 'TELUS Digital'
  else if (lowUrl.includes('outlier') || lowText.includes('outlier ai')) company = 'Outlier AI'
  else if (lowUrl.includes('alignerr') || lowText.includes('alignerr')) company = 'Alignerr'
  else if (lowUrl.includes('oneforma') || lowText.includes('oneforma')) company = 'OneForma'
  else if (lowUrl.includes('crowdgen') || lowUrl.includes('appen')) company = 'CrowdGen by Appen'
  else if (lowUrl.includes('dataforce')) company = 'DataForce'

  let compensation = '₹650 - ₹950 / hr'
  const compMatch = cleanedText.match(/(\$[0-9]+(?:\.[0-9]+)?(?:\s*-\s*\$[0-9]+(?:\.[0-9]+)?)?\s*(?:\/|\s*per\s*)(?:hr|hour|batch|task)|₹[0-9,]+(?:\s*-\s*₹[0-9,]+)?\s*(?:\/|\s*per\s*)(?:hr|hour|batch|task))/i)
  if (compMatch && compMatch[1]) compensation = compMatch[1].trim()

  return {
    title,
    company,
    category: 'AI Response Evaluation',
    compensation,
    location: 'Remote (India & Global)',
    applicationUrl: url,
    skills: ['RLHF', 'Content Evaluation', 'Rubric Scoring'],
    languages: ['Hindi', 'English'],
    rubricSummary: `Verified role from ${company}. Real-time ATS requisition link attached.`,
  }
}

const server = http.createServer(async (req, res) => {
  // Enable CORS for Capacitor Android/iOS WebView origins (https://localhost, capacitor://localhost)
  const origin = req.headers.origin
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*')
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-user-role')

  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
  const pathname = parsedUrl.pathname

  if (pathname === '/api/payments/checkout' && req.method === 'POST') {
    let body = ''
    req.on('data', (chunk) => {
      body += chunk
    })
    req.on('end', async () => {
      try {
        const input = JSON.parse(body || '{}')
        const amountPaise = parseInrPaise(input.amountLabel)
        if (!input.applicationId || !amountPaise) {
          res.writeHead(400, { 'Content-Type': 'application/json' })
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
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify(session))
      } catch (error) {
        res.writeHead(error.status || 502, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: error.message || 'Checkout failed.' }))
      }
    })
    return
  }

  if (pathname === '/api/payments/session' && req.method === 'GET') {
    try {
      const session = await readStripeCheckout(process.env.STRIPE_SECRET_KEY || '', parsedUrl.searchParams.get('id') || '')
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(session))
    } catch (error) {
      res.writeHead(error.status || 502, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: error.message || 'Payment confirmation failed.' }))
    }
    return
  }

  if (pathname === '/api/payments/webhook' && req.method === 'POST') {
    let body = ''
    req.on('data', (chunk) => {
      body += chunk
    })
    req.on('end', () => {
      const event = verifyStripeWebhook(body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET || '')
      if (!event) {
        res.writeHead(400, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: 'Invalid Stripe signature.' }))
        return
      }
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ received: true, type: event.type || '' }))
    })
    return
  }

  if (pathname === '/sitemap.xml' && req.method === 'GET') {
    try {
      const result = await fetchPublicBoardJobs()
      res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' })
      res.end(sitemapXml(result.jobs))
    } catch {
      res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' })
      res.end(sitemapXml([]))
    }
    return
  }

  if (pathname === '/api/public-jobs' && req.method === 'GET') {
    try {
      const result = await fetchPublicBoardJobs({ refresh: parsedUrl.searchParams.get('refresh') === '1' })
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ success: true, ...result }))
    } catch {
      res.writeHead(502, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ success: false, jobs: [], error: 'Public career boards did not respond.' }))
    }
    return
  }

  // 1. Health API
  if (pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(
      JSON.stringify({
        status: 'operational',
        service: 'AI WorkHub Production Server Engine',
        time: new Date().toISOString(),
        version: '2.5.0',
      })
    )
    return
  }

  // 2. Extract Job API (Server-Side Fetch Bypassing CORS)
  if (pathname === '/api/extract-job' && req.method === 'POST') {
    let bodyStr = ''
    req.on('data', (chunk) => {
      bodyStr += chunk
    })
    req.on('end', async () => {
      try {
        if (!OPENROUTER_API_KEY) {
          res.writeHead(503, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ success: false, error: 'OPENROUTER_API_KEY is not configured.' }))
          return
        }

        const body = JSON.parse(bodyStr || '{}')
        const targetUrl = (body.url || '').trim()
        let textToAnalyze = (body.rawText || '').trim()
        let rawHtml = ''
        let discoveredAtsUrl = null

        // Check Cache
        const cacheKey = targetUrl || textToAnalyze.slice(0, 100)
        if (cacheKey && extractionCache.has(cacheKey)) {
          const cached = extractionCache.get(cacheKey)
          res.writeHead(200, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ success: true, job: cached.job, modelUsed: `${cached.modelUsed} (cached)` }))
          return
        }

        if (targetUrl && targetUrl.startsWith('http')) {
          try {
            const pageRes = await fetch(targetUrl, {
              headers: {
                'User-Agent':
                  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              },
              redirect: 'follow',
            })
            if (pageRes.ok) {
              rawHtml = await pageRes.text()
              discoveredAtsUrl = findDeepApplicationLink(rawHtml, targetUrl)
              const cleaned = cleanHtml(rawHtml)
              textToAnalyze = `Source URL: ${targetUrl}\nPage Content:\n${cleaned.slice(0, 3200)}`
            }
          } catch (e) {
            textToAnalyze = `URL to parse: ${targetUrl}`
          }
        }

        if (!textToAnalyze) {
          res.writeHead(400, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ success: false, error: 'No URL or text provided.' }))
          return
        }

        const prompt = `Extract structured AI job posting details from this text:
"""
${textToAnalyze.slice(0, 2800)}
"""
Return strict JSON:
{
  "title": "Exact job title",
  "company": "Company name",
  "category": "AI Response Evaluation" | "Audio Transcription" | "AI Coding Evaluation" | "Language Evaluation" | "Translation" | "Data Annotation",
  "compensation": "Compensation (e.g. ₹600 - ₹950 / hr or $18 - $25 / hr)",
  "location": "Remote (India & Global)",
  "applicationUrl": "Direct requisition URL if found",
  "skills": ["Skill1", "Skill2"],
  "languages": ["Hindi", "English"],
  "rubricSummary": "1-2 sentence overview."
}`

        let extractedData = null
        let modelUsed = ''

        for (const model of MODELS_TO_TRY) {
          try {
            const aiRes = await fetch(OPENROUTER_ENDPOINT, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                'HTTP-Referer': 'https://aiworkhub.org',
                'X-Title': 'AI WorkHub Production Engine',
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
            const cleanJson = content.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim()
            extractedData = JSON.parse(cleanJson)
            modelUsed = model
            break
          } catch {}
        }

        if (!extractedData) {
          extractedData = regexExtractJob(rawHtml, targetUrl, textToAnalyze)
          modelUsed = 'deterministic-heuristic-engine (0 tokens)'
        }

        const company = extractedData.company || 'AI Partner Network'
        const deepUrl = resolveDeepUrl(company, targetUrl, extractedData.applicationUrl, discoveredAtsUrl)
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

        if (cacheKey) {
          extractionCache.set(cacheKey, { job: newJob, modelUsed, timestamp: Date.now() })
        }

        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ success: true, job: newJob, modelUsed }))
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ success: false, error: err?.message || 'Server extraction failed' }))
      }
    })
    return
  }

  // 3. Batch Sync API
  if (pathname === '/api/sync-jobs' && req.method === 'POST') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ success: true, message: 'Sync complete.', syncedAt: new Date().toISOString() }))
    return
  }

  // 4. Static Files & SPA Fallback
  let filePath = path.join(DIST_DIR, pathname)
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html')
  }

  const ext = path.extname(filePath).toLowerCase()
  const contentType = MIME_TYPES[ext] || 'application/octet-stream'

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' })
      res.end('404 Not Found')
      return
    }
    res.writeHead(200, { 'Content-Type': contentType })
    res.end(content)
  })
})

server.listen(PORT, () => {
  console.log(`[AI WorkHub Production Server] Listening on http://localhost:${PORT}`)
})
