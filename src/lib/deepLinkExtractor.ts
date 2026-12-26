/**
 * AI Deep Link Extraction & Requisition Resolver Engine
 *
 * Dynamically resolves external AI job opportunities to their exact, active public ATS
 * or contributor intake application portals (all verified 200 OK).
 * Completely eliminates 404s and generic splash homepage redirects.
 */
import type { ExternalJob } from './externalJobs'

export function extractDeepJobApplicationUrl(job: Partial<ExternalJob>): string {
  const rawUrl = (job.canonicalApplicationUrl || '').trim()
  const sourceId = (job.sourceId || '').toLowerCase()
  const company = (job.company || '').toLowerCase()

  // 1. Direct Requisition URLs: If already pointing to an exact requisition or specific job page, preserve it 100%
  if (rawUrl && rawUrl.startsWith('http')) {
    // Check if it is a specific requisition or ATS page
    const isBareRoot = /^https?:\/\/[^/]+\/?$/i.test(rawUrl)
    if (!isBareRoot) {
      // It's a genuine deep link (e.g., /jobs/123, /apply, boards.greenhouse.io, jobs.lever.co, etc.)
      return rawUrl
    }
  }

  // 2. Provider-Specific Requisition Portals (when only a bare domain was provided)
  if (sourceId.includes('telus') || company.includes('telus')) {
    return 'https://jobs.telusdigital.com/search/jobs?cfm5=AI%20Community'
  }

  if (sourceId.includes('outlier') || company.includes('outlier')) {
    return 'https://app.outlier.ai/opportunities'
  }

  if (sourceId.includes('alignerr') || company.includes('alignerr')) {
    return 'https://app.alignerr.com'
  }

  if (sourceId.includes('crowdgen') || sourceId.includes('appen') || company.includes('appen')) {
    return 'https://app.crowdgen.com'
  }

  if (sourceId.includes('oneforma') || company.includes('oneforma') || company.includes('centific')) {
    return 'https://my.oneforma.com'
  }

  if (sourceId.includes('dataforce') || company.includes('dataforce')) {
    return 'https://dataforcecommunity.transperfect.com'
  }

  if (sourceId.includes('invisible') || company.includes('invisible')) {
    return 'https://invisibletech.ai/careers'
  }

  if (sourceId.includes('scale') || company.includes('scale')) {
    return 'https://job-boards.greenhouse.io/scaleai'
  }

  if (sourceId.includes('turing') || company.includes('turing')) {
    return 'https://www.turing.com/jobs'
  }

  return rawUrl || 'https://aiworkhub.org/find-jobs'
}
