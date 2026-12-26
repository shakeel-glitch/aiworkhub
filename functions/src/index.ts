import * as admin from 'firebase-admin'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import { onCall, onRequest, HttpsError } from 'firebase-functions/v2/https'
import {
  ExternalJobSource,
  ExternalJob,
  JobSyncLog,
  WorkerJobPreferences,
} from './types'
import { GreenhouseLeverAdapter } from './adapters/GreenhouseLeverAdapter'
import { RssFeedAdapter } from './adapters/RssFeedAdapter'
import { CsvAdapter } from './adapters/CsvAdapter'
import { NormalizationService } from './services/NormalizationService'
import { DeduplicationService } from './services/DeduplicationService'
import { JobAlertService } from './services/JobAlertService'

if (admin.apps.length === 0) {
  admin.initializeApp()
}

const db = admin.firestore()

/**
 * 1. CLOUD SCHEDULER: Periodic synchronization every 30 minutes
 */
export const syncScheduledJobs = onSchedule('*/30 * * * *', async () => {
  const sourcesSnap = await db
    .collection('external_job_sources')
    .where('status', '==', 'active')
    .get()

  if (sourcesSnap.empty) {
    console.log('No active external job sources found.')
    return
  }

  for (const doc of sourcesSnap.docs) {
    const source = doc.data() as ExternalJobSource
    await runSourceSync(source, 'scheduled')
  }
})

/**
 * 2. CALLABLE: Manual sync triggered from Admin Dashboard
 */
export const syncSourceManual = onCall(async (request) => {
  const { sourceId } = request.data
  if (!sourceId) {
    throw new HttpsError('invalid-argument', 'sourceId is required')
  }

  const doc = await db.collection('external_job_sources').doc(sourceId).get()
  if (!doc.exists) {
    throw new HttpsError('not-found', `Source with ID "${sourceId}" not found`)
  }

  const source = doc.data() as ExternalJobSource
  const result = await runSourceSync(source, 'manual_admin')
  return result
})

/**
 * 3. HTTP: Secure application redirect and click analytics logger
 * Worker clicks Apply -> Hit this endpoint -> Click logged -> 302 to canonical URL
 */
export const redirectExternalJob = onRequest(async (req, res) => {
  const jobId = (req.query.jobId as string) || (req.body?.jobId as string)
  const workerUid = (req.query.workerUid as string) || (req.body?.workerUid as string)

  if (!jobId) {
    res.status(400).send('jobId parameter is required')
    return
  }

  try {
    const jobRef = db.collection('external_jobs').doc(jobId)
    const jobSnap = await jobRef.get()

    if (!jobSnap.exists) {
      res.status(404).send('Job listing not found or has been removed')
      return
    }

    const job = jobSnap.data() as ExternalJob

    // Log the click event
    await db.collection('job_clicks').add({
      jobId,
      sourceId: job.sourceId,
      sourceName: job.sourceName,
      workerUid: workerUid || 'anonymous',
      targetUrl: job.canonicalApplicationUrl,
      userAgent: req.headers['user-agent'] || 'unknown',
      referrer: req.headers['referer'] || req.headers['referrer'] || 'direct',
      timestamp: new Date().toISOString(),
    })

    // Increment click count atomically
    await jobRef.update({
      clickCount: admin.firestore.FieldValue.increment(1),
    })

    // Secure HTTP 302 Redirection to external provider portal
    res.redirect(302, job.canonicalApplicationUrl)
  } catch (err) {
    console.error('Redirect failed:', err)
    res.status(500).send('Internal server error during job redirection')
  }
})

/**
 * 4. CALLABLE: Admin CSV Batch Importer
 */
export const importJobsFromCsv = onCall(async (request) => {
  const { sourceId, csvData } = request.data
  if (!sourceId || !csvData) {
    throw new HttpsError('invalid-argument', 'sourceId and csvData are required')
  }

  const sourceDoc = await db.collection('external_job_sources').doc(sourceId).get()
  const source: ExternalJobSource = sourceDoc.exists
    ? (sourceDoc.data() as ExternalJobSource)
    : {
        id: sourceId,
        name: 'Manual CSV Import',
        website: 'https://ai-workhub.org',
        integrationType: 'csv',
        endpointUrl: '',
        permissionStatus: 'authorized',
        syncFrequencyMinutes: 0,
        status: 'active',
        lastSyncAt: null,
        lastSuccessfulSyncAt: null,
        errorCount: 0,
        lastErrorMessage: null,
        totalJobsCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

  const adapter = new CsvAdapter(source, csvData)
  const syncResult = await adapter.fetchJobs()

  const existingJobsSnap = await db.collection('external_jobs').limit(500).get()
  const existingJobs = existingJobsSnap.docs.map((d) => d.data() as ExternalJob)

  let inserted = 0
  let duplicates = 0
  const batch = db.batch()

  for (const raw of syncResult.jobs) {
    const job = NormalizationService.normalize(raw, source)
    if (!job) continue

    const { isDuplicate, duplicateRecord } = DeduplicationService.checkDuplicate(job, existingJobs)
    if (isDuplicate) {
      duplicates++
      if (duplicateRecord) {
        const dupRef = db.collection('job_duplicates').doc(duplicateRecord.id)
        batch.set(dupRef, duplicateRecord)
      }
      continue
    }

    const jobRef = db.collection('external_jobs').doc(job.id)
    batch.set(jobRef, job)
    existingJobs.push(job)
    inserted++
  }

  await batch.commit()

  return {
    success: true,
    totalParsed: syncResult.jobs.length,
    inserted,
    duplicates,
    errors: syncResult.errors,
  }
})

/**
 * Core synchronization pipeline executor
 */
async function runSourceSync(
  source: ExternalJobSource,
  trigger: 'scheduled' | 'manual_admin' | 'task_queue'
): Promise<JobSyncLog> {
  const startedAt = new Date().toISOString()
  const errors: string[] = []
  let jobsInserted = 0
  let jobsUpdated = 0
  let duplicatesDetected = 0

  let adapter
  switch (source.integrationType) {
    case 'greenhouse':
    case 'lever':
    case 'api':
      adapter = new GreenhouseLeverAdapter(source)
      break
    case 'rss':
      adapter = new RssFeedAdapter(source)
      break
    default:
      adapter = new GreenhouseLeverAdapter(source)
  }

  try {
    const { jobs: rawJobs, errors: adapterErrors } = await adapter.fetchJobs()
    errors.push(...adapterErrors)

    // Load existing active jobs for duplicate detection
    const existingSnap = await db.collection('external_jobs').limit(1000).get()
    const existingJobs = existingSnap.docs.map((d) => d.data() as ExternalJob)

    const batch = db.batch()

    for (const raw of rawJobs) {
      const normalized = NormalizationService.normalize(raw, source)
      if (!normalized) continue

      // Duplicate check
      const { isDuplicate, duplicateRecord } = DeduplicationService.checkDuplicate(
        normalized,
        existingJobs
      )

      if (isDuplicate) {
        duplicatesDetected++
        if (duplicateRecord) {
          const dupRef = db.collection('job_duplicates').doc(duplicateRecord.id)
          batch.set(dupRef, duplicateRecord)
        }
        continue
      }

      const jobRef = db.collection('external_jobs').doc(normalized.id)
      const existing = existingJobs.find((j) => j.id === normalized.id)

      if (existing) {
        batch.update(jobRef, {
          title: normalized.title,
          description: normalized.description,
          lastVerifiedAt: new Date().toISOString(),
          status: 'published',
        })
        jobsUpdated++
      } else {
        batch.set(jobRef, normalized)
        jobsInserted++
        existingJobs.push(normalized)
      }
    }

    await batch.commit()

    // Dispatch Alerts for newly inserted jobs
    if (jobsInserted > 0) {
      dispatchJobAlerts(rawJobs.slice(0, jobsInserted), source).catch(console.error)
    }

    // Update source status
    await db.collection('external_job_sources').doc(source.id).update({
      lastSyncAt: startedAt,
      lastSuccessfulSyncAt: new Date().toISOString(),
      errorCount: errors.length > 0 ? admin.firestore.FieldValue.increment(1) : 0,
      lastErrorMessage: errors.length > 0 ? errors[0] : null,
      totalJobsCount: admin.firestore.FieldValue.increment(jobsInserted),
      status: 'active',
      updatedAt: new Date().toISOString(),
    })
  } catch (err: unknown) {
    const msg = (err as Error).message || String(err)
    errors.push(`Critical sync error: ${msg}`)

    await db.collection('external_job_sources').doc(source.id).update({
      lastSyncAt: startedAt,
      errorCount: admin.firestore.FieldValue.increment(1),
      lastErrorMessage: msg,
      status: 'error',
      updatedAt: new Date().toISOString(),
    })
  }

  const finishedAt = new Date().toISOString()
  const log: JobSyncLog = {
    id: `log_${source.id}_${Date.now()}`,
    sourceId: source.id,
    sourceName: source.name,
    startedAt,
    finishedAt,
    status: errors.length === 0 ? 'success' : jobsInserted > 0 ? 'partial' : 'failed',
    jobsFetched: jobsInserted + jobsUpdated + duplicatesDetected,
    jobsInserted,
    jobsUpdated,
    duplicatesDetected,
    errors,
    trigger,
  }

  await db.collection('job_sync_logs').doc(log.id).set(log)
  return log
}

/**
 * Match worker preferences and log alerts
 */
async function dispatchJobAlerts(rawJobs: any[], source: ExternalJobSource) {
  const prefsSnap = await db.collection('worker_job_preferences').limit(200).get()
  if (prefsSnap.empty) return

  const preferencesList = prefsSnap.docs.map((d) => d.data() as WorkerJobPreferences)

  for (const raw of rawJobs) {
    const job = NormalizationService.normalize(raw, source)
    if (!job) continue

    for (const prefs of preferencesList) {
      const { matched, reasons } = JobAlertService.isMatch(job, prefs)
      if (matched) {
        const alert = JobAlertService.createAlertRecord(prefs.workerUid, job, reasons)
        await db.collection('job_alerts').doc(alert.id).set(alert)
      }
    }
  }
}
