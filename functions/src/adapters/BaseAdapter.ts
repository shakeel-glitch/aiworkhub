import { ExternalJobSource, RawJobPayload } from '../types'

export interface AdapterSyncResult {
  jobs: RawJobPayload[]
  errors: string[]
}

export abstract class BaseSourceAdapter {
  protected source: ExternalJobSource

  constructor(source: ExternalJobSource) {
    this.source = source
  }

  /**
   * Main adapter method to retrieve raw job postings from the external source
   */
  abstract fetchJobs(): Promise<AdapterSyncResult>

  /**
   * Safe URL validation: Must be valid HTTP/HTTPS and not local/prohibited
   */
  protected isValidHttpUrl(stringUrl: string): boolean {
    try {
      const url = new URL(stringUrl)
      return (
        (url.protocol === 'http:' || url.protocol === 'https:') &&
        !url.hostname.includes('localhost') &&
        !url.hostname.includes('127.0.0.1')
      )
    } catch {
      return false
    }
  }

  /**
   * Strip HTML tags from strings for clean blurb and summary extraction
   */
  protected sanitizeText(input?: string): string {
    if (!input) return ''
    return input
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, ' ')
      .trim()
  }
}
