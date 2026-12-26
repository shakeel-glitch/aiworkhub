import { BaseSourceAdapter, AdapterSyncResult } from './BaseAdapter'
import { RawJobPayload } from '../types'

export class RssFeedAdapter extends BaseSourceAdapter {
  async fetchJobs(): Promise<AdapterSyncResult> {
    const jobs: RawJobPayload[] = []
    const errors: string[] = []

    if (!this.source.endpointUrl || !this.isValidHttpUrl(this.source.endpointUrl)) {
      return { jobs, errors: [`Invalid feed URL: ${this.source.endpointUrl}`] }
    }

    try {
      const response = await fetch(this.source.endpointUrl, {
        headers: {
          'User-Agent': 'AIWorkHub-RssAggregator/1.0',
          Accept: 'application/rss+xml, application/xml, text/xml',
        },
      })

      if (!response.ok) {
        throw new Error(`Feed fetch failed: HTTP ${response.status}`)
      }

      const xmlText = await response.text()

      // Parse standard RSS <item> tags
      const itemRegex = /<item>([\s\S]*?)<\/item>/gi
      let match: RegExpExecArray | null

      while ((match = itemRegex.exec(xmlText)) !== null) {
        const itemContent = match[1]

        const title = this.extractTag(itemContent, 'title')
        const link = this.extractTag(itemContent, 'link')
        const description = this.extractTag(itemContent, 'description')
        const pubDate = this.extractTag(itemContent, 'pubDate')
        const guid = this.extractTag(itemContent, 'guid') || link

        if (title && link && this.isValidHttpUrl(link)) {
          jobs.push({
            externalId: guid,
            title: this.sanitizeText(title),
            company: this.source.name,
            blurb: this.sanitizeText(description).slice(0, 220),
            description: this.sanitizeText(description),
            url: link,
            location: 'Remote / Global',
            isRemote: true,
            publishedAt: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
          })
        }
      }
    } catch (err: unknown) {
      errors.push(`RSS feed error for ${this.source.name}: ${(err as Error).message}`)
    }

    return { jobs, errors }
  }

  private extractTag(xml: string, tag: string): string {
    const cdataRegex = new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]><\\/${tag}>`, 'i')
    const cdataMatch = cdataRegex.exec(xml)
    if (cdataMatch) return cdataMatch[1].trim()

    const standardRegex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i')
    const match = standardRegex.exec(xml)
    return match ? match[1].trim() : ''
  }
}
