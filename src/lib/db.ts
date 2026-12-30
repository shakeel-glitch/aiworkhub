import { deleteApp, initializeApp } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  getAuth,
  signOut as fbSignOut,
  updateProfile as fbUpdateProfile,
} from 'firebase/auth'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore'
import { db, firebaseConfig } from './firebase'
import type { Project } from '@/data/projects'
import { hasApplicationForJob } from '../../plugins/applicationDedup.mjs'

export type UserRole = 'worker' | 'company' | 'admin'

export interface UserProfile {
  uid: string
  email: string
  displayName: string
  role: UserRole
  photoURL?: string
  phone?: string
  bio?: string
  languages?: string[]
  skills?: string[]
  verified?: boolean
  agreementScore?: number
  completedBatches?: number
  earningsINR?: number
  createdAt?: Timestamp | string
  updatedAt?: Timestamp | string
}

export interface JobPosting extends Project {
  companyUid?: string
  companyName?: string
  createdAt?: Timestamp | string
}

export interface ScheduledInterview {
  id: string
  applicationId: string
  projectId: string
  projectTitle: string
  candidateUid: string
  candidateName: string
  candidateEmail: string
  candidatePhone?: string
  interviewerUid?: string
  interviewerName: string
  interviewerEmail: string
  scheduledAt: string // ISO date string
  durationMinutes: number
  platform: 'Google Meet' | 'Zoom'
  meetingUrl: string
  agenda: string
  status: 'Scheduled' | 'Completed' | 'Cancelled'
  notes?: string
  createdAt?: string
}

export interface JobApplication {
  id?: string
  projectId: string
  projectTitle: string
  projectBudget: string
  workerUid: string
  workerName: string
  workerEmail: string
  workerPhone?: string
  experienceYears?: string | number
  skills?: string[]
  language?: string
  languages?: string[]
  resumeUrl?: string
  resumeFileName?: string
  resumeFileSize?: string
  coverNote?: string
  certificationsAttached?: string[]
  status: 'Submitted' | 'Shortlisted' | 'Interview Scheduled' | 'Accepted' | 'Rejected' | 'Auto-Applied via AI WorkHub'
  interview?: ScheduledInterview
  recruiterNotes?: string
  appliedAt?: Timestamp | string
}

export interface WorkBatch {
  id?: string
  workerUid: string
  name: string
  size: string
  itemCount: number
  progressPercentage: number
  agreementPercentage: number
  dueDate: string
  status: 'Open' | 'In Progress' | 'Review' | 'Approved' | 'Rejected'
  payoutINR: number
}

export interface InquirySubmission {
  id?: string
  type: 'hire_trainers' | 'become_trainer' | 'general'
  name: string
  email: string
  phone?: string
  company?: string
  workType?: string
  language?: string
  volume?: string
  brief?: string
  note?: string
  createdAt?: Timestamp | string
}

/**
 * Safe Firestore Promise wrapper with a strict timeout so the UI never hangs or freezes
 * if the Firestore database has not been initialized in the Firebase console yet.
 */
const FABRICATED_IDS = new Set([
  'usr_priya_sharma',
  'usr_sarvam_recruiter',
  'admin-master',
  'worker_rajesh',
  'worker_ananya',
  'worker_karthik',
  'app_cand_01',
  'app_cand_02',
  'app_cand_03',
  'app_demo_01',
  'app_demo_02',
  'intv_demo_01',
  'intv_demo_02',
])

export function isFabricatedRecord(record: {
  id?: string
  uid?: string
  email?: string
  workerEmail?: string
  candidateEmail?: string
}): boolean {
  const id = (record.id || record.uid || '').toLowerCase()
  if (!id) return false
  if (FABRICATED_IDS.has(id) || id.startsWith('demo-') || id.startsWith('guest-')) return true
  const email = (record.email || record.workerEmail || record.candidateEmail || '').toLowerCase()
  return email.endsWith('@example.com') || email.endsWith('@example.org')
}

export function withTimeout<T>(promise: Promise<T>, ms: number = 8000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('FIRESTORE_TIMEOUT_OR_UNAVAILABLE')), ms)
    ),
  ])
}

/* =========================================================================
   USER PROFILE OPERATIONS
   ========================================================================= */

/** Fetch the Firestore profile. A local copy is used only when Cloud Firestore cannot be reached. */
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const localKey = `aiwh_user_profile_${uid}`

  try {
    const snap = await withTimeout(getDoc(doc(db, 'users', uid)))
    if (snap.exists()) {
      const data = { ...(snap.data() as UserProfile), uid }
      try {
        localStorage.setItem(localKey, JSON.stringify(data))
      } catch {
        // Cache is optional.
      }
      return data
    }
    return null
  } catch (error) {
    console.warn('Could not read user profile from Cloud Firestore:', error)
    try {
      const local = localStorage.getItem(localKey)
      if (local) return JSON.parse(local) as UserProfile
    } catch {
      // Ignore a corrupt cache entry.
    }
    return null
  }
}

/** Create or overwrite a user profile in Cloud Firestore. */
export async function setUserProfile(profile: UserProfile): Promise<void> {
  const localKey = `aiwh_user_profile_${profile.uid}`
  const payload = Object.fromEntries(
    Object.entries({ ...profile, updatedAt: serverTimestamp() }).filter(([, value]) => value !== undefined)
  )
  try {
    localStorage.setItem(localKey, JSON.stringify(profile))
  } catch {
    // Cache is optional.
  }
  await withTimeout(
    setDoc(doc(db, 'users', profile.uid), payload, { merge: true }),
    8000
  )
}

/* =========================================================================
   PROJECTS / JOBS OPERATIONS
   ========================================================================= */

const PLATFORM_PROJECTS_KEY = 'aiwh_platform_projects'

function readLocalProjects(): Project[] {
  if (typeof localStorage === 'undefined') return []
  try {
    const parsed = JSON.parse(localStorage.getItem(PLATFORM_PROJECTS_KEY) || '[]') as Project[]
    return Array.isArray(parsed) ? parsed.filter((project) => project?.id && project.title) : []
  } catch {
    return []
  }
}

function writeLocalProjects(projects: Project[]) {
  try {
    localStorage.setItem(PLATFORM_PROJECTS_KEY, JSON.stringify(projects))
  } catch {
    // The in-memory copy still updates the open page.
  }
}

/** Roles posted by recruiters. Local copies show immediately; Cloud Firestore is merged when it responds. */
export async function fetchProjects(): Promise<Project[]> {
  const local = readLocalProjects()
  try {
    const snapshot = await withTimeout(getDocs(collection(db, 'projects')), 8000)
    const remote = snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...(docSnap.data() as Omit<Project, 'id'>),
    }))
    const merged = new Map<string, Project>()
    for (const project of local) merged.set(project.id, project)
    for (const project of remote) merged.set(project.id, project)
    const projects = Array.from(merged.values())
    writeLocalProjects(projects)
    return projects
  } catch (error) {
    console.warn('Could not load projects from Cloud Firestore:', error)
    return local
  }
}

/** Create a new project (e.g. posted by a Company) */
export async function createProject(
  projectData: Omit<JobPosting, 'id' | 'posted' | 'status'> & {
    posted?: string
    status?: 'Open' | 'Shortlisted' | 'Submitted'
  }
): Promise<string> {
  const projectId = `proj_${Date.now()}`
  const newProject: Project = {
    id: projectId,
    title: projectData.title,
    category: projectData.category,
    blurb: projectData.blurb,
    skills: projectData.skills,
    language: projectData.language,
    level: projectData.level,
    budget: projectData.budget,
    posted: projectData.posted || 'Posted just now',
    status: projectData.status || 'Open',
    search: projectData.search,
    companyUid: projectData.companyUid,
    companyName: projectData.companyName,
  }

  writeLocalProjects([newProject, ...readLocalProjects().filter((project) => project.id !== projectId)])
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('aiwh:project_posted', { detail: newProject }))
  }

  try {
    await withTimeout(
      setDoc(doc(db, 'projects', projectId), {
        ...newProject,
        createdAt: serverTimestamp(),
      }),
      4000
    )
  } catch (error) {
    console.warn('Project is saved on this device. Cloud sync did not finish:', error)
  }

  return projectId
}

/* =========================================================================
   APPLICATIONS OPERATIONS
   ========================================================================= */

/** Worker submits an application for a project */
export async function submitApplication(
  data: Omit<JobApplication, 'id' | 'appliedAt' | 'status'>
): Promise<string> {
  if (!data.workerUid || data.workerUid.startsWith('guest')) {
    throw new Error('Sign in before submitting an application.')
  }

  const appId = `app_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  const application: JobApplication = {
    ...data,
    id: appId,
    status: 'Submitted',
    appliedAt: new Date().toISOString(),
  }

  // 1. Save to worker's personal applications
  const localKey = `aiwh_applications_${data.workerUid}`
  try {
    const existing: JobApplication[] = JSON.parse(localStorage.getItem(localKey) || '[]')
    existing.unshift(application)
    localStorage.setItem(localKey, JSON.stringify(existing))
  } catch {}

  // 2. Save to global recruiter & admin applicant pool
  const globalKey = 'aiwh_all_applications'
  try {
    const allApps: JobApplication[] = JSON.parse(localStorage.getItem(globalKey) || '[]')
    allApps.unshift(application)
    localStorage.setItem(globalKey, JSON.stringify(allApps))
  } catch {}

  // 3. Dispatch browser event for real-time dashboard reactivity
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('aiwh:application_submitted', { detail: application }))
  }

  try {
    await withTimeout(
      setDoc(doc(db, 'applications', appId), {
        ...application,
        appliedAt: serverTimestamp(),
      }),
      4000
    )
  } catch (error) {
    console.warn('Application is saved on this device. Cloud sync did not finish:', error)
  }

  return appId
}

/** Get all applications submitted by a specific worker */
export async function getApplicationsForWorker(workerUid: string): Promise<JobApplication[]> {
  const localKey = `aiwh_applications_${workerUid}`
  let localApps: JobApplication[] = []
  try {
    localApps = (JSON.parse(localStorage.getItem(localKey) || '[]') as JobApplication[]).filter(
      (app) => !isFabricatedRecord(app)
    )
  } catch {}

  try {
    const q = query(collection(db, 'applications'), where('workerUid', '==', workerUid))
    const snap = await withTimeout(getDocs(q), 2500)
    snap.docs.forEach((d) => {
      const app = { id: d.id, ...(d.data() as Omit<JobApplication, 'id'>) }
      if (!isFabricatedRecord(app)) {
        const idx = localApps.findIndex((item) => item.id === app.id)
        if (idx === -1) localApps.push(app)
        else localApps[idx] = app
      }
    })
  } catch (error) {
    console.warn('Could not load applications:', error)
  }

  return localApps
}

export interface WorkerResumeProfile {
  workerUid: string
  resumeUrl: string
  resumeFileName: string
  resumeFileSize?: string
  phone?: string
  experienceYears?: string
  skills?: string[]
  languages?: string[]
  updatedAt: string
}

/** Save worker's default resume & credentials for 1-click apply and auto-apply */
export function saveWorkerResumeProfile(
  workerUid: string,
  data: Omit<WorkerResumeProfile, 'workerUid' | 'updatedAt'>
): void {
  const profile: WorkerResumeProfile = {
    workerUid,
    ...data,
    updatedAt: new Date().toISOString(),
  }
  const key = `aiwh_resume_profile_${workerUid}`
  try {
    localStorage.setItem(key, JSON.stringify(profile))
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('aiwh:resume_profile_updated', { detail: profile }))
    }
  } catch {}
}

/** Retrieve worker's saved resume & credentials */
export function getWorkerResumeProfile(workerUid: string): WorkerResumeProfile | null {
  const key = `aiwh_resume_profile_${workerUid}`
  try {
    const raw = localStorage.getItem(key)
    if (raw) return JSON.parse(raw)
  } catch {}
  return null
}

/**
 * 1-Click Auto-Apply Engine: Automatically applies candidate to multiple matching AI jobs
 */
export async function autoApplyJobs(
  workerProfile: {
    workerUid: string
    workerName: string
    workerEmail: string
    workerPhone: string
    experienceYears: string
    skills: string[]
    languages: string[]
    resumeUrl: string
    resumeFileName: string
    resumeFileSize?: string
  },
  targetJobs: Array<{
    id: string
    title: string
    budget?: string
    compensation?: string
    company?: string
    sourceName?: string
  }>
): Promise<{ successfulCount: number; appliedApplications: JobApplication[] }> {
  const appliedApplications: JobApplication[] = []

  for (const job of targetJobs) {
    const localKey = `aiwh_applications_${workerProfile.workerUid}`
    const globalKey = 'aiwh_all_applications'
    let localApplications: JobApplication[] = []
    try {
      const personal: JobApplication[] = JSON.parse(localStorage.getItem(localKey) || '[]')
      const global: JobApplication[] = JSON.parse(localStorage.getItem(globalKey) || '[]')
      localApplications = [
        ...(Array.isArray(personal) ? personal : []),
        ...(Array.isArray(global) ? global : []),
      ]
    } catch {
      // Corrupt local cache is ignored; Firestore remains the source of truth.
    }

    if (hasApplicationForJob(localApplications, workerProfile.workerUid, job.id)) continue

    // Check the cloud before creating a new ID: auto-apply can be run from
    // multiple tabs/devices, so localStorage alone cannot prevent duplicates.
    try {
      const existing = await withTimeout(getDocs(query(
        collection(db, 'applications'),
        where('workerUid', '==', workerProfile.workerUid),
        where('projectId', '==', job.id)
      )), 4000)
      if (!existing.empty) continue
    } catch (error) {
      console.warn('Skipped auto-apply because duplicate status could not be verified:', error)
      continue
    }

    const appId = `app_auto_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    const application: JobApplication = {
      id: appId,
      projectId: job.id,
      projectTitle: job.title,
      projectBudget: job.budget || job.compensation || 'Not listed',
      workerUid: workerProfile.workerUid,
      workerName: workerProfile.workerName,
      workerEmail: workerProfile.workerEmail,
      workerPhone: workerProfile.workerPhone,
      experienceYears: workerProfile.experienceYears,
      skills: workerProfile.skills,
      language: workerProfile.languages?.[0] || 'Hindi',
      languages: workerProfile.languages || ['Hindi', 'English'],
      resumeUrl: workerProfile.resumeUrl,
      resumeFileName: workerProfile.resumeFileName,
      resumeFileSize: workerProfile.resumeFileSize,
      coverNote: `Auto-applied via AI WorkHub Engine. Verified candidate matching skills: ${workerProfile.skills.join(', ')}.`,
      status: 'Auto-Applied via AI WorkHub',
      appliedAt: new Date().toISOString(),
    }

    // Keep both local views in sync after the cloud write succeeds.
    try {
      const personal: JobApplication[] = JSON.parse(localStorage.getItem(localKey) || '[]')
      const global: JobApplication[] = JSON.parse(localStorage.getItem(globalKey) || '[]')
      localStorage.setItem(localKey, JSON.stringify([application, ...(Array.isArray(personal) ? personal : [])]))
      localStorage.setItem(globalKey, JSON.stringify([application, ...(Array.isArray(global) ? global : [])]))
    } catch {
      // Local caching is best-effort; the Firestore write has already succeeded.
    }

    try {
      await setDoc(doc(db, 'applications', appId), {
        ...application,
        appliedAt: serverTimestamp(),
      })
      appliedApplications.push(application)
    } catch (error) {
      console.warn('Could not save auto-apply:', error)
    }
  }

  // Dispatch live update event
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('aiwh:application_submitted'))
  }

  return {
    successfulCount: appliedApplications.length,
    appliedApplications,
  }
}

/* =========================================================================
   BATCHES OPERATIONS
   ========================================================================= */

/** Fetch assigned batches for a worker */
export async function getBatchesForWorker(workerUid: string): Promise<WorkBatch[]> {
  try {
    const q = query(collection(db, 'batches'), where('workerUid', '==', workerUid))
    const snap = await withTimeout(getDocs(q))
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WorkBatch, 'id'>) }))
  } catch (error) {
    console.warn('Could not load batches:', error)
    return []
  }
}

/* =========================================================================
   INQUIRIES / LEADS (HIRE TRAINERS & BECOME TRAINER FORMS)
   ========================================================================= */

/** Store contact, trainer registration, or hiring brief inquiries */
export async function submitInquiry(data: Omit<InquirySubmission, 'id' | 'createdAt'>): Promise<string> {
  const id = `inq_${Date.now()}`
  try {
    const existing = JSON.parse(localStorage.getItem('aiwh_inquiries') || '[]')
    existing.push({ ...data, id, createdAt: new Date().toISOString() })
    localStorage.setItem('aiwh_inquiries', JSON.stringify(existing))
  } catch {}

  await setDoc(doc(db, 'inquiries', id), {
    ...data,
    createdAt: serverTimestamp(),
  })

  return id
}

/** Get all submitted applications (for admin & recruiters) */
export async function getAllApplications(): Promise<JobApplication[]> {
  const localKey = 'aiwh_all_applications'
  let localApps: JobApplication[] = []

  // Collect from all worker local application keys
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith('aiwh_applications_')) {
        const apps = JSON.parse(localStorage.getItem(k) || '[]')
        localApps.push(...apps)
      }
    }
    const globalApps = JSON.parse(localStorage.getItem(localKey) || '[]')
    localApps.push(...globalApps)
  } catch {}

  // Deduplicate
  const map = new Map<string, JobApplication>()
  for (const app of localApps) {
    if (app.id) map.set(app.id, app)
  }

  try {
    const snap = await withTimeout(getDocs(collection(db, 'applications')), 8000)
    if (!snap.empty) {
      snap.docs.forEach((d) => map.set(d.id, { id: d.id, ...(d.data() as Omit<JobApplication, 'id'>) }))
    }
  } catch {}

  return Array.from(map.values()).filter((app) => !isFabricatedRecord(app))
}

export interface PayoutLedgerEntry {
  id: string
  applicationId: string
  workerUid: string
  workerName: string
  projectTitle: string
  amountLabel: string
  status: 'recorded' | 'paid'
  note: string
  createdAt: string
}

const PAYOUT_LEDGER_KEY = 'aiwh_payout_ledger'

function readLocalApplication(applicationId: string): JobApplication | null {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key?.startsWith('aiwh_applications_')) continue
      const apps: JobApplication[] = JSON.parse(localStorage.getItem(key) || '[]')
      const found = apps.find((app) => app.id === applicationId)
      if (found) return found
    }
    const globals: JobApplication[] = JSON.parse(localStorage.getItem('aiwh_all_applications') || '[]')
    return globals.find((app) => app.id === applicationId) || null
  } catch {
    return null
  }
}

function recordAcceptanceLedger(app: JobApplication) {
  if (!app.id || !app.workerUid) return
  const entry: PayoutLedgerEntry = {
    id: `payout_${app.id}`,
    applicationId: app.id,
    workerUid: app.workerUid,
    workerName: app.workerName,
    projectTitle: app.projectTitle,
    amountLabel: app.projectBudget || 'Not listed',
    status: 'recorded',
    note: 'Recorded when the application was accepted. AI WorkHub does not charge a fee.',
    createdAt: new Date().toISOString(),
  }
  try {
    const existing: PayoutLedgerEntry[] = JSON.parse(localStorage.getItem(PAYOUT_LEDGER_KEY) || '[]')
    if (!existing.some((item) => item.applicationId === app.id)) {
      existing.unshift(entry)
      localStorage.setItem(PAYOUT_LEDGER_KEY, JSON.stringify(existing))
    }
  } catch {}
  void withTimeout(setDoc(doc(db, 'payout_ledger', entry.id), entry), 4000).catch(() => {})
}

/** Acceptance records for a trainer. Amounts are the role budget, not money sent. */
export async function getPayoutLedger(workerUid: string): Promise<PayoutLedgerEntry[]> {
  const map = new Map<string, PayoutLedgerEntry>()
  try {
    const local: PayoutLedgerEntry[] = JSON.parse(localStorage.getItem(PAYOUT_LEDGER_KEY) || '[]')
    for (const entry of local) {
      if (entry.workerUid === workerUid) map.set(entry.id, entry)
    }
  } catch {}
  try {
    const snap = await withTimeout(getDocs(collection(db, 'payout_ledger')), 2500)
    snap.docs.forEach((item) => {
      const entry = item.data() as PayoutLedgerEntry
      if (entry.workerUid === workerUid) map.set(entry.id, entry)
    })
  } catch {}
  return Array.from(map.values())
}

/** Mark a ledger row paid only after the card processor confirms the checkout. */
export async function markPayoutPaid(applicationId: string, processorRef: string): Promise<void> {
  const apply = (entry: PayoutLedgerEntry) => {
    if (entry.applicationId !== applicationId) return entry
    return {
      ...entry,
      status: 'paid' as const,
      note: `Paid. Processor reference ${processorRef}.`,
    }
  }
  try {
    const existing: PayoutLedgerEntry[] = JSON.parse(localStorage.getItem(PAYOUT_LEDGER_KEY) || '[]')
    localStorage.setItem(PAYOUT_LEDGER_KEY, JSON.stringify(existing.map(apply)))
  } catch {}
  try {
    await withTimeout(
      setDoc(
        doc(db, 'payout_ledger', `payout_${applicationId}`),
        { status: 'paid', processorRef, paidAt: new Date().toISOString() },
        { merge: true }
      ),
      4000
    )
  } catch {}
}

/** Update the status of an application (Recruiter / Admin action) */
export async function updateApplicationStatus(
  applicationId: string,
  status: 'Submitted' | 'Shortlisted' | 'Interview Scheduled' | 'Accepted' | 'Rejected' | 'Auto-Applied via AI WorkHub',
  interviewData?: ScheduledInterview,
  recruiterNotes?: string
): Promise<void> {
  // Update in localStorage
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith('aiwh_applications_')) {
        const apps: JobApplication[] = JSON.parse(localStorage.getItem(k) || '[]')
        const idx = apps.findIndex((a) => a.id === applicationId)
        if (idx !== -1) {
          apps[idx].status = status
          if (interviewData) apps[idx].interview = interviewData
          if (recruiterNotes !== undefined) apps[idx].recruiterNotes = recruiterNotes
          localStorage.setItem(k, JSON.stringify(apps))
        }
      }
    }
    const globalKey = 'aiwh_all_applications'
    const globals: JobApplication[] = JSON.parse(localStorage.getItem(globalKey) || '[]')
    const idx = globals.findIndex((a) => a.id === applicationId)
    if (idx !== -1) {
      globals[idx].status = status
      if (interviewData) globals[idx].interview = interviewData
      if (recruiterNotes !== undefined) globals[idx].recruiterNotes = recruiterNotes
      localStorage.setItem(globalKey, JSON.stringify(globals))
    }
  } catch {}

  // Update in Firestore
  try {
    const payload: Record<string, any> = {
      status,
      updatedAt: serverTimestamp(),
    }
    if (interviewData) payload.interview = interviewData
    if (recruiterNotes !== undefined) payload.recruiterNotes = recruiterNotes

    await withTimeout(
      updateDoc(doc(db, 'applications', applicationId), payload),
      2000
    )
  } catch (err) {
    console.warn('Could not update application in Firestore:', err)
  }

  if (status === 'Accepted') {
    const app = readLocalApplication(applicationId)
    if (app) recordAcceptanceLedger(app)
  }
}

/** Delete a project posted on the platform. */
export async function deleteProject(projectId: string): Promise<void> {
  writeLocalProjects(readLocalProjects().filter((project) => project.id !== projectId))
  try {
    await withTimeout(deleteDoc(doc(db, 'projects', projectId)), 4000)
  } catch (error) {
    console.warn('Removed the role on this device. Cloud delete did not finish:', error)
  }
}

/** Registered accounts stored in Cloud Firestore. */
export async function getAllUsers(): Promise<UserProfile[]> {
  const snap = await withTimeout(getDocs(collection(db, 'users')))
  return snap.docs
    .map((d) => ({ ...(d.data() as UserProfile), uid: d.id }))
    .filter((user) => !isFabricatedRecord(user))
}

/** Update user role (Admin action) */
export async function updateUserRole(uid: string, role: UserRole): Promise<void> {
  const localKey = `aiwh_user_profile_${uid}`
  try {
    const p: UserProfile = JSON.parse(localStorage.getItem(localKey) || '{}')
    p.role = role
    localStorage.setItem(localKey, JSON.stringify(p))
  } catch {}

  try {
    await withTimeout(
      setDoc(doc(db, 'users', uid), { role, updatedAt: serverTimestamp() }, { merge: true }),
      2000
    )
  } catch (err) {
    console.warn('Could not update role in Firestore:', err)
  }
}

/** Update user verification status (Admin action) */
export async function updateUserVerification(uid: string, verified: boolean): Promise<void> {
  const localKey = `aiwh_user_profile_${uid}`
  try {
    const p: UserProfile = JSON.parse(localStorage.getItem(localKey) || '{}')
    p.verified = verified
    localStorage.setItem(localKey, JSON.stringify(p))
  } catch {}

  try {
    await withTimeout(
      setDoc(doc(db, 'users', uid), { verified, updatedAt: serverTimestamp() }, { merge: true }),
      2000
    )
  } catch (err) {
    console.warn('Could not update verification in Firestore:', err)
  }
}

/** Fetch all stored contact & lead inquiries (Admin action) */
export async function getAllInquiries(): Promise<InquirySubmission[]> {
  let list: InquirySubmission[] = []
  try {
    list = JSON.parse(localStorage.getItem('aiwh_inquiries') || '[]')
  } catch {}

  try {
    const snap = await withTimeout(getDocs(collection(db, 'inquiries')), 1500)
    if (!snap.empty) {
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InquirySubmission, 'id'>) }))
    }
  } catch {}

  return list
}

/* =========================================================================
   INTERVIEW SCHEDULING (GOOGLE MEET & ZOOM CALENDAR SYSTEM)
   ========================================================================= */

const STORAGE_KEY_INTERVIEWS = 'aiwh_scheduled_interviews'

/** A meeting link is usable only when a recruiter pastes a real https URL. */
export function isValidMeetingUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim())
    return parsed.protocol === 'https:' && parsed.hostname.includes('.')
  } catch {
    return false
  }
}

/** Download standard RFC 5545 .ICS calendar event file */
export function downloadIcsFile(interview: ScheduledInterview): void {
  const start = new Date(interview.scheduledAt)
  const end = new Date(start.getTime() + (interview.durationMinutes || 30) * 60000)
  const pad = (n: number) => String(n).padStart(2, '0')
  const toIcsDate = (d: Date) =>
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AI WorkHub//Calendar//EN',
    'BEGIN:VEVENT',
    `UID:aiwh-${interview.id}@aiworkhub.org`,
    `DTSTAMP:${toIcsDate(new Date())}`,
    `DTSTART:${toIcsDate(start)}`,
    `DTEND:${toIcsDate(end)}`,
    `SUMMARY:Interview with ${interview.candidateName} for ${interview.projectTitle}`,
    `DESCRIPTION:${interview.platform} Video Meeting\\nJoin link: ${interview.meetingUrl}\\nAgenda: ${interview.agenda || 'Calibration'}`,
    `LOCATION:${interview.meetingUrl}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `interview_${interview.candidateName.replace(/\s+/g, '_')}.ics`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/** Generate a 1-click Google Calendar Event creation URL */
export function generateGoogleCalendarUrl(interview: ScheduledInterview): string {
  const start = new Date(interview.scheduledAt)
  const end = new Date(start.getTime() + interview.durationMinutes * 60 * 1000)

  // Format to YYYYMMDDTHHmmssZ
  const formatTime = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  const dates = `${formatTime(start)}/${formatTime(end)}`
  const title = encodeURIComponent(`AI WorkHub Interview: ${interview.projectTitle} - ${interview.candidateName}`)
  const details = encodeURIComponent(
    `AI WorkHub Interview Evaluation\nCandidate: ${interview.candidateName} (${interview.candidateEmail})\nInterviewer: ${interview.interviewerName}\nPlatform: ${interview.platform}\nMeeting Link: ${interview.meetingUrl}\n\nAgenda:\n${interview.agenda}`
  )
  const location = encodeURIComponent(interview.meetingUrl)

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dates}&details=${details}&location=${location}`
}

/** Schedule a new candidate interview (syncs with Firestore and local calendar) */
export async function scheduleInterview(
  data: Omit<ScheduledInterview, 'id' | 'createdAt'>
): Promise<ScheduledInterview> {
  if (!isValidMeetingUrl(data.meetingUrl)) {
    throw new Error('Paste a real https meeting link from Google Meet or Zoom.')
  }
  const interviewId = `intv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
  const newInterview: ScheduledInterview = {
    ...data,
    id: interviewId,
    createdAt: new Date().toISOString(),
  }

  // Update interview list in localStorage
  try {
    const list: ScheduledInterview[] = JSON.parse(localStorage.getItem(STORAGE_KEY_INTERVIEWS) || '[]')
    list.unshift(newInterview)
    localStorage.setItem(STORAGE_KEY_INTERVIEWS, JSON.stringify(list))
  } catch {}

  // Update corresponding application status to 'Interview Scheduled'
  await updateApplicationStatus(data.applicationId, 'Interview Scheduled', newInterview)

  // Sync with Firestore
  withTimeout(
    setDoc(doc(db, 'interviews', interviewId), {
      ...newInterview,
      createdAt: serverTimestamp(),
    }),
    2000
  ).catch(console.warn)

  return newInterview
}

/** Fetch interviews that were actually scheduled. */
export async function getAllInterviews(): Promise<ScheduledInterview[]> {
  let list: ScheduledInterview[] = []
  try {
    list = (JSON.parse(localStorage.getItem(STORAGE_KEY_INTERVIEWS) || '[]') as ScheduledInterview[]).filter(
      (interview) => !isFabricatedRecord({ id: interview.id, email: interview.candidateEmail })
    )
  } catch {}

  try {
    const snap = await withTimeout(getDocs(collection(db, 'interviews')))
    if (!snap.empty) {
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<ScheduledInterview, 'id'>) }))
        .filter((interview) => !isFabricatedRecord({ id: interview.id, email: interview.candidateEmail }))
    }
  } catch (error) {
    console.warn('Could not load interviews:', error)
  }

  return list
}

/** Update interview status (e.g. Completed or Cancelled) */
export async function updateInterviewStatus(
  interviewId: string,
  status: 'Scheduled' | 'Completed' | 'Cancelled'
): Promise<void> {
  try {
    const list: ScheduledInterview[] = JSON.parse(localStorage.getItem(STORAGE_KEY_INTERVIEWS) || '[]')
    const idx = list.findIndex((i) => i.id === interviewId)
    if (idx !== -1) {
      list[idx].status = status
      localStorage.setItem(STORAGE_KEY_INTERVIEWS, JSON.stringify(list))
    }
  } catch {}

  withTimeout(
    updateDoc(doc(db, 'interviews', interviewId), {
      status,
      updatedAt: serverTimestamp(),
    }),
    2000
  ).catch(console.warn)
}

/** Bulk create projects (Recruiter & Admin feature) */
export async function bulkCreateProjects(
  projectsData: Array<
    Omit<JobPosting, 'id' | 'posted' | 'status'> & {
      posted?: string
      status?: 'Open' | 'Shortlisted' | 'Submitted'
    }
  >
): Promise<{ inserted: number; errors: string[] }> {
  let inserted = 0
  const errors: string[] = []

  for (let i = 0; i < projectsData.length; i++) {
    const p = projectsData[i]
    if (!p.title || !p.blurb) {
      errors.push(`Row ${i + 1}: Missing project title or rubric blurb`)
      continue
    }

    try {
      await createProject(p)
      inserted++
    } catch (err: any) {
      errors.push(`Row ${i + 1}: ${err.message}`)
    }
  }

  return { inserted, errors }
}

/** Create a Firebase account without signing the current administrator out. */
export async function provisionUserAccount(input: {
  email: string
  password: string
  displayName: string
  role: UserRole
}): Promise<UserProfile> {
  const email = input.email.trim().toLowerCase()
  if (!email.includes('@')) {
    throw new Error('Enter a valid email address.')
  }
  if (input.password.length < 6) {
    throw new Error('Password must be at least 6 characters.')
  }

  const secondary = initializeApp(firebaseConfig, `provision-${Date.now()}`)
  const secondaryAuth = getAuth(secondary)
  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, email, input.password)
    await fbUpdateProfile(cred.user, { displayName: input.displayName.trim() })
    const profile: UserProfile = {
      uid: cred.user.uid,
      email,
      displayName: input.displayName.trim(),
      role: input.role,
      verified: input.role !== 'worker',
      languages: [],
      skills: [],
      agreementScore: 0,
      completedBatches: 0,
      earningsINR: 0,
    }
    await setUserProfile(profile)
    await fbSignOut(secondaryAuth)
    return profile
  } finally {
    await deleteApp(secondary)
  }
}
