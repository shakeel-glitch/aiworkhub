import { BaseSourceAdapter, AdapterSyncResult } from './BaseAdapter'
import { RawJobPayload } from '../types'

export class CsvAdapter extends BaseSourceAdapter {
  private rawCsvContent?: string

  constructor(source: any, csvContent?: string) {
    super(source)
    this.rawCsvContent = csvContent
  }

  async fetchJobs(): Promise<AdapterSyncResult> {
    const jobs: RawJobPayload[] = []
    const errors: string[] = []

    if (!this.rawCsvContent) {
      return { jobs, errors: ['No CSV content provided for import'] }
    }

    const lines = this.rawCsvContent.split(/\r?\n/).filter((l) => l.trim().length > 0)
    if (lines.length < 2) {
      return { jobs, errors: ['CSV file must contain a header line and at least one job record'] }
    }

    const header = lines[0].split(',').map((h) => h.trim().toLowerCase())
    const titleIdx = header.findIndex((h) => h.includes('title'))
    const urlIdx = header.findIndex((h) => h.includes('url') || h.includes('link'))
    const compIdx = header.findIndex((h) => h.includes('pay') || h.includes('rate') || h.includes('compensation'))
    const catIdx = header.findIndex((h) => h.includes('cat'))
    const langIdx = header.findIndex((h) => h.includes('lang'))
    const skillsIdx = header.findIndex((h) => h.includes('skill'))

    if (titleIdx === -1 || urlIdx === -1) {
      return {
        jobs,
        errors: ['CSV missing required columns: must contain "title" and "url" headers'],
      }
    }

    for (let i = 1; i < lines.length; i++) {
      const parts = this.parseCsvLine(lines[i])
      const title = parts[titleIdx]
      const url = parts[urlIdx]

      if (!title || !url || !this.isValidHttpUrl(url)) {
        errors.push(`Row ${i + 1}: Skipped due to missing title or invalid URL`)
        continue
      }

      jobs.push({
        externalId: `csv_${i}_${encodeURIComponent(url.slice(-20))}`,
        title: this.sanitizeText(title),
        company: this.source.name || 'Verified Partner',
        url: url.trim(),
        categoryHint: catIdx !== -1 ? parts[catIdx] : undefined,
        compensation: compIdx !== -1 && parts[compIdx] ? parts[compIdx].trim() : undefined,
        languages: langIdx !== -1 && parts[langIdx] ? parts[langIdx].split(';').map((s) => s.trim()) : undefined,
        skills: skillsIdx !== -1 && parts[skillsIdx] ? parts[skillsIdx].split(';').map((s) => s.trim()) : undefined,
        location: 'Remote',
        isRemote: true,
        publishedAt: new Date().toISOString(),
      })
    }

    return { jobs, errors }
  }

  private parseCsvLine(line: string): string[] {
    const result: string[] = []
    let current = ''
    let insideQuotes = false

    for (let i = 0; i < line.length; i++) {
      const char = line[i]
      if (char === '"' || char === "'") {
        insideQuotes = !insideQuotes
      } else if (char === ',' && !insideQuotes) {
        result.push(current.trim())
        current = ''
      } else {
        current += char
      }
    }
    result.push(current.trim())
    return result
  }
}
