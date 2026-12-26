/**
 * Live requisitions from public employer boards.
 * Titles, locations and apply URLs come from the board response. Nothing is invented.
 */

const GREENHOUSE_BOARDS = [
  ['scaleai', 'Scale AI'],
  ['anthropic', 'Anthropic'],
  ['cohere', 'Cohere'],
  ['huggingface', 'Hugging Face'],
  ['labelbox', 'Labelbox'],
  ['snorkelai', 'Snorkel AI'],
  ['appen', 'Appen'],
  ['turing', 'Turing'],
]

const LEVER_BOARDS = [
  ['scaleai', 'Scale AI'],
  ['anthropic', 'Anthropic'],
  ['cohere', 'Cohere'],
]

const SKIP =
  /\b(sales|account executive|business development|marketing|recruiter|recruiting|talent acquisition|payroll|counsel|attorney|finance|accountant|copywriter|communications|customer support|executive assistant|facilities|receptionist|partnership)\b/i

const OFF_TOPIC =
  /\b(biology|biological|political|policy advocacy|army|pharma)\b/i

const KEEP =
  /\b(annotat\w*|label(?:ing|ling|ler|ers)?|linguist\w*|trainer|transcri\w*|rlhf|rater|rating|evaluat\w*|alignment|safety|machine learning|research (scientist|engineer|intern)|language model|\bllm\b|\bnlp\b|prompt|red[- ]team|post[- ]training|data\s*ops|data operations|human data|applied ai|forward deployed)\b/i

let cache = { at: 0, jobs: [] }

export function isRelevantPublicTitle(title) {
  const text = String(title || '')
  if (SKIP.test(text) || OFF_TOPIC.test(text)) return false
  return KEEP.test(text)
}

export function categoryForTitle(title) {
  const t = String(title || '').toLowerCase()
  if (/audio|transcript|speech/.test(t)) return 'Audio Transcription'
  if (/translat/.test(t)) return 'Translation'
  if (/annotat|label/.test(t)) return 'Data Annotation'
  if (/evaluat|rlhf|alignment|safety/.test(t)) return 'AI Response Evaluation'
  if (/cod(e|ing)/.test(t)) return 'AI Coding Evaluation'
  return 'AI Training'
}

function listing(fields) {
  const now = new Date().toISOString()
  return {
    id: fields.id,
    sourceId: fields.sourceId,
    sourceName: fields.company,
    externalJobId: fields.externalJobId,
    title: fields.title,
    company: fields.company,
    blurb: fields.blurb,
    description: fields.blurb,
    category: categoryForTitle(fields.title),
    skills: [],
    languages: [],
    countryEligibility: ['Global'],
    isRemote: /remote/i.test(fields.location || ''),
    location: fields.location || 'See employer listing',
    compensation: null,
    canonicalApplicationUrl: fields.url,
    status: 'published',
    duplicateOf: null,
    clickCount: 0,
    publishedAt: fields.publishedAt || now,
    expiresAt: null,
    lastVerifiedAt: now,
  }
}

export function mapGreenhouseJob(slug, company, job) {
  const title = String(job?.title || '').trim()
  const url = String(job?.absolute_url || '').trim()
  if (!isRelevantPublicTitle(title)) return null
  if (!url.startsWith('https://')) return null
  const location = String(job?.location?.name || '').trim()
  return listing({
    id: `gh_${slug}_${job.id}`,
    sourceId: `greenhouse_${slug}`,
    company,
    externalJobId: String(job.id),
    title,
    url,
    location,
    publishedAt: job.updated_at || null,
    blurb: location
      ? `${company} lists this role on its public Greenhouse board. Location: ${location}.`
      : `${company} lists this role on its public Greenhouse board.`,
  })
}

export function mapLeverJob(slug, company, job) {
  const title = String(job?.text || '').trim()
  const url = String(job?.hostedUrl || '').trim()
  if (!isRelevantPublicTitle(title)) return null
  if (!url.startsWith('https://')) return null
  const location = String(job?.categories?.location || '').trim()
  return listing({
    id: `lever_${slug}_${job.id}`,
    sourceId: `lever_${slug}`,
    company,
    externalJobId: String(job.id),
    title,
    url,
    location,
    publishedAt: job.createdAt ? new Date(job.createdAt).toISOString() : null,
    blurb: location
      ? `${company} lists this role on its public Lever board. Location: ${location}.`
      : `${company} lists this role on its public Lever board.`,
  })
}

async function readJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (!res.ok) return null
  return res.json()
}

export async function fetchPublicBoardJobs({ refresh = false } = {}) {
  const fresh = Date.now() - cache.at < 10 * 60 * 1000
  if (!refresh && fresh && cache.jobs.length > 0) {
    return { jobs: cache.jobs, cached: true, fetchedAt: new Date(cache.at).toISOString() }
  }

  const jobs = []
  const errors = []

  await Promise.all([
    ...GREENHOUSE_BOARDS.map(async ([slug, company]) => {
      try {
        const data = await readJson(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs`)
        for (const job of data?.jobs || []) {
          const mapped = mapGreenhouseJob(slug, company, job)
          if (mapped) jobs.push(mapped)
        }
      } catch (error) {
        errors.push(`${company} Greenhouse: ${error?.message || 'unavailable'}`)
      }
    }),
    ...LEVER_BOARDS.map(async ([slug, company]) => {
      try {
        const data = await readJson(`https://api.lever.co/v0/postings/${slug}?mode=json`)
        if (!Array.isArray(data)) return
        for (const job of data) {
          const mapped = mapLeverJob(slug, company, job)
          if (mapped) jobs.push(mapped)
        }
      } catch (error) {
        errors.push(`${company} Lever: ${error?.message || 'unavailable'}`)
      }
    }),
  ])

  const seen = new Set()
  const unique = jobs.filter((job) => {
    const key = job.canonicalApplicationUrl
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })

  if (unique.length > 0) cache = { at: Date.now(), jobs: unique }

  return {
    jobs: unique,
    cached: false,
    fetchedAt: new Date().toISOString(),
    errors,
  }
}

const SITEMAP_PATHS = [
  '/',
  '/find-jobs',
  '/become-trainer',
  '/hire-trainers',
  '/academy',
  '/solutions',
  '/trust',
  '/privacy',
  '/help',
]

export function sitemapXml(jobs, origin = 'https://aiworkhub.org') {
  const base = String(origin || 'https://aiworkhub.org').replace(/\/$/, '')
  const locs = [
    ...SITEMAP_PATHS.map((path) => `${base}${path}`),
    ...(jobs || []).map((job) => `${base}/job/${encodeURIComponent(job.id)}`),
  ]
  const body = locs
    .map((loc) => `  <url><loc>${loc.replace(/&/g, '&amp;')}</loc></url>`)
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`
}
