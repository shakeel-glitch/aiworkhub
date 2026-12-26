import { BaseSourceAdapter, AdapterSyncResult } from './BaseAdapter'
import { RawJobPayload } from '../types'

export class GreenhouseLeverAdapter extends BaseSourceAdapter {
  async fetchJobs(): Promise<AdapterSyncResult> {
    const jobs: RawJobPayload[] = []
    const errors: string[] = []

    if (!this.source.endpointUrl || !this.isValidHttpUrl(this.source.endpointUrl)) {
      return { jobs, errors: [`Invalid endpoint URL for source: ${this.source.name}`] }
    }

    try {
      const response = await fetch(this.source.endpointUrl, {
        headers: {
          'User-Agent': 'AIWorkHub-JobAggregator/1.0 (+https://ai-workhub.org/sources)',
          Accept: 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()

      // Greenhouse Board API Format: { jobs: [ { id, title, absolute_url, location, updated_at } ] }
      if (data && Array.isArray(data.jobs)) {
        for (const item of data.jobs) {
          if (!item.title || !item.absolute_url) continue

          const locationName = item.location?.name || 'Remote'
          const isRemote =
            locationName.toLowerCase().includes('remote') ||
            item.title.toLowerCase().includes('remote')

          jobs.push({
            externalId: String(item.id || item.absolute_url),
            title: this.sanitizeText(item.title),
            company: this.source.name,
            blurb: `Opportunity with ${this.source.name}. Location: ${locationName}. Apply on official application page.`,
            url: item.absolute_url,
            location: locationName,
            isRemote,
            publishedAt: item.updated_at || new Date().toISOString(),
          })
        }
      } else if (Array.isArray(data)) {
        // Lever Postings API Format: [ { id, text, hostedUrl, categories: { location, commitment } } ]
        for (const item of data) {
          if (!item.text || !item.hostedUrl) continue

          const locationName = item.categories?.location || 'Remote'
          const isRemote =
            locationName.toLowerCase().includes('remote') ||
            item.text.toLowerCase().includes('remote')

          jobs.push({
            externalId: String(item.id || item.hostedUrl),
            title: this.sanitizeText(item.text),
            company: this.source.name,
            blurb: `Role with ${this.source.name}. Work type: ${item.categories?.commitment || 'Contract'}.`,
            url: item.hostedUrl,
            location: locationName,
            isRemote,
            publishedAt: item.createdAt ? new Date(item.createdAt).toISOString() : new Date().toISOString(),
          })
        }
      }
    } catch (err: unknown) {
      const message = (err as Error).message || String(err)
      errors.push(`Sync failed for ${this.source.name}: ${message}`)
    }

    return { jobs, errors }
  }
}
