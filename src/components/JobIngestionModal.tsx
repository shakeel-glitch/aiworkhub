import { useState, useRef, type FormEvent } from 'react'
import {
  X,
  FileSpreadsheet,
  Edit3,
  Globe,
  Upload,
  CheckCircle2,
  Loader2,
  Download,
  Link as LinkIcon,
  PlusCircle,
  Sparkles,
  Zap,
  ExternalLink,
} from 'lucide-react'
import * as XLSX from 'xlsx'
import { AI_JOB_CATEGORIES, type AiJobCategory, type ExternalJob } from '@/lib/externalJobs'
import { createProject, bulkCreateProjects } from '@/lib/db'
import { createExternalJob } from '@/lib/externalJobs'
import { aiExtractJobAndLinkFromPastedInput } from '@/lib/aiJobFetcher'
import { sendJobAlertEmail } from '@/lib/emailService'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface JobIngestionModalProps {
  isAdmin?: boolean
  companyName?: string
  companyUid?: string
  onClose: () => void
  onSuccess: () => void
}

function mapToProjectCategory(cat: string): 'Annotation' | 'Evaluation' | 'Transcription' | 'Multilingual' | 'Prompting' {
  if (cat.includes('Annotation') || cat.includes('Labelling') || cat.includes('Classification') || cat.includes('Collection')) {
    return 'Annotation'
  }
  if (cat.includes('Evaluation') || cat.includes('Coding')) {
    return 'Evaluation'
  }
  if (cat.includes('Transcription') || cat.includes('Recording') || cat.includes('Audio') || cat.includes('Voice')) {
    return 'Transcription'
  }
  if (cat.includes('Translation') || cat.includes('Language')) {
    return 'Multilingual'
  }
  return 'Prompting'
}

export function JobIngestionModal({
  isAdmin = false,
  companyName = 'Verified Hiring Partner',
  companyUid,
  onClose,
  onSuccess,
}: JobIngestionModalProps) {
  const [activeTab, setActiveTab] = useState<'ai_extract' | 'manual' | 'excel' | 'api'>('manual')

  // AI Paste Extractor State
  const [aiPastedInput, setAiPastedInput] = useState('')
  const [aiExtracting, setAiExtracting] = useState(false)
  const [extractedJob, setExtractedJob] = useState<ExternalJob | null>(null)
  const [notifyCandidates, setNotifyCandidates] = useState(true)

  // Manual Form State
  const [title, setTitle] = useState('')
  const [sourceName, setSourceName] = useState(companyName)
  const [category, setCategory] = useState<AiJobCategory>('AI Response Evaluation')
  const [budget, setBudget] = useState('')
  const [language, setLanguage] = useState('Hindi')
  const [skills, setSkills] = useState('')
  const [location, setLocation] = useState('Remote (India)')
  const [blurb, setBlurb] = useState('')
  const [canonicalUrl, setCanonicalUrl] = useState('')
  const [jobScope, setJobScope] = useState<'internal' | 'external'>('internal')
  const [submitting, setSubmitting] = useState(false)

  // Excel / CSV File State
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [parsedRows, setParsedRows] = useState<any[]>([])
  const [importing, setImporting] = useState(false)

  // API Integration State
  const [apiEndpoint, setApiEndpoint] = useState('https://api.partner.aiworkhub.in/v1/jobs')
  const [apiAuthToken, setApiAuthToken] = useState('')
  const [apiSourceName, setApiSourceName] = useState('Outlier Partner API')
  const [apiSyncFrequency, setApiSyncFrequency] = useState('30')
  const [apiTesting, setApiTesting] = useState(false)

  // AI Paste Extraction Handler
  async function handleAIExtract() {
    if (!aiPastedInput.trim()) {
      toast.error('Please paste a job URL or job description text to extract.')
      return
    }
    setAiExtracting(true)
    try {
      const res = await aiExtractJobAndLinkFromPastedInput(aiPastedInput.trim())
      if (res.job) {
        setExtractedJob(res.job)
        toast.success(`✨ Extracted "${res.job.title}" from ${res.job.company}! Verified link ready.`)
      } else {
        toast.error(res.error || 'Failed to extract job details.')
      }
    } catch {
      toast.error('AI extraction encountered an issue. You can enter details manually.')
    } finally {
      setAiExtracting(false)
    }
  }

  async function handlePublishExtractedJob() {
    if (!extractedJob) return
    setSubmitting(true)
    try {
      await createExternalJob(extractedJob)
      if (notifyCandidates) {
        sendJobAlertEmail('candidates@aiworkhub.in', 'AI WorkHub Talent Pool', {
          title: extractedJob.title,
          company: extractedJob.company,
          compensation: extractedJob.compensation || 'Competitive Compensation',
          category: extractedJob.category,
          url: extractedJob.canonicalApplicationUrl,
        })
      }
      toast.success(`Published "${extractedJob.title}" to AI WorkHub catalog! Candidate alerts dispatched.`)
      onSuccess()
    } catch (err) {
      console.error(err)
      toast.error('Failed to publish extracted job.')
    } finally {
      setSubmitting(false)
    }
  }

  function handleLoadExtractedIntoManual() {
    if (!extractedJob) return
    setTitle(extractedJob.title)
    setSourceName(extractedJob.company)
    setCategory(extractedJob.category)
    setBudget(extractedJob.compensation || '')
    setLanguage(extractedJob.languages?.[0] || 'Hindi')
    setSkills(extractedJob.skills?.join(', ') || 'RLHF, Evaluation')
    setLocation(extractedJob.location || 'Remote (India)')
    setBlurb(extractedJob.blurb)
    setCanonicalUrl(extractedJob.canonicalApplicationUrl)
    setJobScope('external')
    setActiveTab('manual')
    toast.info('Extracted details transferred into manual editor!')
  }

  // Manual Submit
  async function handleManualSubmit(e: FormEvent) {
    e.preventDefault()
    if (!title.trim() || !blurb.trim()) {
      toast.error('Title and job description are required.')
      return
    }

    setSubmitting(true)
    try {
      const skillsArray = skills.split(',').map((s) => s.trim()).filter(Boolean)

      if (jobScope === 'external' && !canonicalUrl.trim().startsWith('https://')) {
        toast.error('Paste the https link where candidates apply.')
        setSubmitting(false)
        return
      }

      if (jobScope === 'internal') {
        const projectCategory = mapToProjectCategory(category)
        await createProject({
          title,
          category: projectCategory,
          blurb,
          skills: skillsArray,
          language,
          level: 'Intermediate',
          budget: budget.trim() || 'Not listed',
          companyUid,
          companyName: sourceName,
          search: `${title.toLowerCase()} ${projectCategory.toLowerCase()} ${language.toLowerCase()}`,
        })
        toast.success(`Project "${title}" published successfully!`)
      } else {
        await createExternalJob({
          sourceId: sourceName.toLowerCase().replace(/\s+/g, '-'),
          sourceName,
          externalJobId: `ext_${Date.now()}`,
          title,
          company: sourceName,
          blurb,
          category,
          skills: skillsArray,
          languages: [language, 'English'],
          countryEligibility: ['India', 'Global'],
          isRemote: true,
          location,
          compensation: budget.trim() || null,
          canonicalApplicationUrl: canonicalUrl.trim(),
          status: 'published',
          expiresAt: null,
        })
        toast.success(`Saved “${title}” with its apply link.`)
      }

      onSuccess()
    } catch (err) {
      console.error(err)
      toast.error('Failed to create job posting.')
    } finally {
      setSubmitting(false)
    }
  }

  // Handle Excel/CSV file upload
  function handleFileUpload(file: File) {
    if (!file) return
    setFileName(file.name)

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer)
        const workbook = XLSX.read(data, { type: 'array' })
        const firstSheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[firstSheetName]
        const json: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' })

        if (!json || json.length === 0) {
          toast.error('The uploaded spreadsheet contains no rows.')
          setParsedRows([])
        } else {
          setParsedRows(json)
          toast.success(`Successfully parsed ${json.length} job rows from ${file.name}!`)
        }
      } catch (err) {
        console.error('Error reading spreadsheet:', err)
        toast.error('Could not parse file. Ensure it is a valid .xlsx or .csv document.')
      }
    }
    reader.readAsArrayBuffer(file)
  }

  // Ingest parsed Excel rows
  async function handleBulkImport() {
    if (parsedRows.length === 0) return
    setImporting(true)
    try {
      const formatted = parsedRows.map((row, idx) => {
        const rawTitle = row.title || row.Title || row['Job Title'] || `AI Specialist Batch #${idx + 1}`
        const rawCategory = row.category || row.Category || 'AI Training'
        const projectCategory = mapToProjectCategory(rawCategory)
        const rawLang = row.language || row.Language || 'Hindi'
        const rawSkills = (row.skills || row.Skills || 'AI Evaluation, Annotation').toString().split(',').map((s: string) => s.trim())
        const rawBlurb = row.description || row.Description || row.blurb || 'Production batch requiring verified evaluation rubric.'
        const rawBudget = row.budget || row.Budget || row.compensation || 'Not listed'
        const rawLevel = (row.level || row.Level || 'Intermediate') as 'Beginner' | 'Intermediate' | 'Advanced'

        return {
          title: rawTitle,
          category: projectCategory,
          blurb: rawBlurb,
          skills: rawSkills,
          language: rawLang,
          level: rawLevel,
          budget: rawBudget,
          companyUid: companyUid || 'bulk-partner',
          companyName: companyName,
          search: `${rawTitle} ${projectCategory} ${rawLang} ${rawSkills.join(' ')}`.toLowerCase(),
        }
      })

      await bulkCreateProjects(formatted)
      toast.success(`Successfully imported ${formatted.length} jobs to AI WorkHub!`)
      onSuccess()
    } catch (err) {
      console.error('Bulk ingest failed:', err)
      toast.error('Bulk job import encountered an error.')
    } finally {
      setImporting(false)
    }
  }

  // Download sample Excel template
  function handleDownloadTemplate() {
    const sampleData = [
      {
        'Job Title': 'Hindi LLM Response Evaluator',
        Category: 'AI Response Evaluation',
        Language: 'Hindi',
        Budget: '₹8,500 / batch',
        Level: 'Intermediate',
        Skills: 'Hindi, RLHF, Factuality',
        Description: 'Rate AI responses on helpfulness, harmlessness and factuality according to golden rubrics.',
      },
      {
        'Job Title': 'Bengali Speech & Audio Transcriber',
        Category: 'Audio Transcription',
        Language: 'Bengali',
        Budget: '₹7,000 / batch',
        Level: 'Beginner',
        Skills: 'Bengali, Acoustic Transcription, Timecodes',
        Description: 'Transcribe conversational Bengali audio snippets with verbatim accuracy.',
      },
      {
        'Job Title': 'Tamil Medical Data Annotation Specialist',
        Category: 'Data Annotation',
        Language: 'Tamil',
        Budget: '₹12,000 / batch',
        Level: 'Advanced',
        Skills: 'Tamil, Entity Extraction, Clinical Terminology',
        Description: 'Annotate medical entities, symptoms, and dosages in translated clinical documentation.',
      },
    ]

    const worksheet = XLSX.utils.json_to_sheet(sampleData)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Job_Import_Template')
    XLSX.writeFile(workbook, 'AI_WorkHub_Job_Import_Template.xlsx')
    toast.success('Excel template downloaded!')
  }

  // Test and sync via API integration
  async function handleTestApiSync() {
    if (!apiEndpoint.trim()) {
      toast.error('API Endpoint URL is required.')
      return
    }

    setApiTesting(true)
    try {
      toast.error('A website address is not a job feed. Paste one https apply link, or import a CSV of real requisitions.')
    } catch {
      toast.error('Failed to reach partner API endpoint.')
    } finally {
      setApiTesting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl my-6 bg-card rounded-2xl border border-border shadow-2xl p-6 sm:p-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <X className="size-5" />
        </button>

        <div>
          <span className="inline-block rounded bg-electric/15 px-2 py-0.5 text-[0.6875rem] font-bold text-electric mb-1">
            Job Ingestion &amp; Distribution Engine
          </span>
          <h2 className="text-xl font-black text-foreground">
            {isAdmin ? 'Create Platform Job or Aggregated Feed' : 'Create & Ingest Hiring Opportunities'}
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Add jobs manually, upload formatted Excel/CSV spreadsheets, or connect an authorized API integration feed.
          </p>
        </div>

        {/* 4 Creation Modality Tabs */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2 border-b border-border pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('ai_extract')}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-lg py-2 px-2.5 text-xs font-bold transition-all',
              activeTab === 'ai_extract'
                ? 'bg-electric text-electric-foreground shadow-sm'
                : 'border border-border text-muted-foreground hover:bg-secondary'
            )}
          >
            <Sparkles className="size-3.5 text-amber-400" />
            AI Smart Paste
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('manual')}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-lg py-2 px-2.5 text-xs font-bold transition-all',
              activeTab === 'manual'
                ? 'bg-electric text-electric-foreground shadow-sm'
                : 'border border-border text-muted-foreground hover:bg-secondary'
            )}
          >
            <Edit3 className="size-3.5" />
            Manual Form
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('excel')}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-lg py-2 px-2.5 text-xs font-bold transition-all',
              activeTab === 'excel'
                ? 'bg-electric text-electric-foreground shadow-sm'
                : 'border border-border text-muted-foreground hover:bg-secondary'
            )}
          >
            <FileSpreadsheet className="size-3.5" />
            Excel / CSV
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('api')}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-lg py-2 px-2.5 text-xs font-bold transition-all',
              activeTab === 'api'
                ? 'bg-electric text-electric-foreground shadow-sm'
                : 'border border-border text-muted-foreground hover:bg-secondary'
            )}
          >
            <Globe className="size-3.5" />
            Partner API
          </button>
        </div>

        {/* TAB 0: AI SMART PASTE & LINK EXTRACTOR */}
        {activeTab === 'ai_extract' && (
          <div className="mt-4 space-y-3.5 text-xs">
            <div className="rounded-xl border border-electric/30 bg-electric/5 p-3.5 text-muted-foreground leading-relaxed">
              <p className="font-bold text-foreground flex items-center gap-1.5 mb-1">
                <Zap className="size-3.5 text-electric" />
                OpenRouter AI Requisition Ingestion Engine (Free Tier)
              </p>
              Paste any external job link (TELUS Digital, Outlier, Alignerr, CrowdGen, OneForma, Greenhouse, Lever) or paste raw job description text. The AI extracts the exact hiring rubric, compensation, and resolves the <strong>verified official application link</strong>.
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="font-semibold text-foreground">
                  Paste Job URL or Job Description Text
                </label>
                <div className="flex items-center gap-1.5 text-[0.625rem]">
                  <span className="text-muted-foreground">Quick test:</span>
                  <button
                    type="button"
                    onClick={() => setAiPastedInput('https://jobs.telusdigital.com/jobs/18457355-internet-safety-evaluator-spanish-es')}
                    className="rounded bg-secondary px-1.5 py-0.5 text-foreground hover:bg-electric hover:text-white transition-colors"
                  >
                    TELUS URL
                  </button>
                  <button
                    type="button"
                    onClick={() => setAiPastedInput('https://job-boards.greenhouse.io/outlier/jobs/4392812005?gh_jid=4392812005')}
                    className="rounded bg-secondary px-1.5 py-0.5 text-foreground hover:bg-electric hover:text-white transition-colors"
                  >
                    Outlier Greenhouse
                  </button>
                </div>
              </div>
              <textarea
                rows={4}
                value={aiPastedInput}
                onChange={(e) => setAiPastedInput(e.target.value)}
                placeholder="https://jobs.telusdigital.com/jobs/... OR paste raw requisition description here..."
                className="w-full rounded-md border border-input bg-background p-3 text-xs leading-relaxed font-mono placeholder:font-sans hover:border-foreground/40 focus:border-ring focus:outline-hidden"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[0.6875rem] text-muted-foreground">
                Powered by Nvidia Nemotron 3.5 Lightning / OpenRouter Free Tier
              </span>
              <button
                type="button"
                disabled={aiExtracting || !aiPastedInput.trim()}
                onClick={handleAIExtract}
                className="inline-flex items-center gap-1.5 rounded-md bg-electric px-4 py-2 font-bold text-electric-foreground hover:bg-electric/90 disabled:opacity-50 shadow-sm"
              >
                {aiExtracting ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
                Extract Requisition with AI
              </button>
            </div>

            {/* Extracted Opportunity Preview Card */}
            {extractedJob && (
              <div className="mt-4 rounded-xl border border-border bg-secondary/30 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-border/80 pb-2">
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[0.6875rem] font-bold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-3" />
                    AI Extracted &amp; Verified Requisition
                  </span>
                  <span className="font-bold text-electric">{extractedJob.compensation}</span>
                </div>

                <div>
                  <h4 className="font-extrabold text-sm text-foreground">{extractedJob.title}</h4>
                  <p className="text-muted-foreground text-[0.6875rem] mt-0.5">
                    Hiring Company: <strong className="text-foreground">{extractedJob.company}</strong> · Category: {extractedJob.category}
                  </p>
                </div>

                {/* Verified Link Card */}
                <div className="rounded-lg border border-border bg-card p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[0.6875rem] font-bold text-muted-foreground uppercase tracking-wider">
                      Verified Application Requisition URL
                    </p>
                    <p className="font-mono text-xs text-foreground truncate mt-0.5">
                      {extractedJob.canonicalApplicationUrl}
                    </p>
                  </div>
                  <a
                    href={extractedJob.canonicalApplicationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded bg-secondary px-2.5 py-1 text-xs font-semibold hover:bg-foreground hover:text-background transition-colors"
                  >
                    Test Link
                    <ExternalLink className="size-3" />
                  </a>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded bg-background px-2 py-0.5 text-[0.625rem] font-bold border border-border">
                    {extractedJob.languages?.join(', ')}
                  </span>
                  {extractedJob.skills?.map((s: string) => (
                    <span key={s} className="rounded bg-secondary px-2 py-0.5 text-[0.625rem] text-muted-foreground">
                      {s}
                    </span>
                  ))}
                </div>

                <p className="text-muted-foreground text-xs leading-relaxed border-t border-border/60 pt-2">
                  {extractedJob.blurb}
                </p>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="notify-candidates"
                    checked={notifyCandidates}
                    onChange={(e) => setNotifyCandidates(e.target.checked)}
                    className="rounded border-input text-electric focus:ring-electric"
                  />
                  <label htmlFor="notify-candidates" className="text-[0.6875rem] text-muted-foreground cursor-pointer">
                    Alert registered candidates matching this language and skills via free email dispatch
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                  <button
                    type="button"
                    onClick={handleLoadExtractedIntoManual}
                    className="rounded-md border border-input px-3 py-1.5 text-xs font-semibold hover:bg-secondary"
                  >
                    Edit in Manual Form
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handlePublishExtractedJob}
                    className="inline-flex items-center gap-1.5 rounded-md bg-electric px-4 py-1.5 text-xs font-bold text-electric-foreground hover:bg-electric/90 disabled:opacity-50"
                  >
                    {submitting ? <Loader2 className="size-3 animate-spin" /> : <CheckCircle2 className="size-3" />}
                    Publish Opportunity Live
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 1: MANUAL JOB CREATION */}
        {activeTab === 'manual' && (
          <form onSubmit={handleManualSubmit} className="mt-4 space-y-3.5 text-xs">
            {isAdmin && (
              <div className="rounded-lg bg-secondary/50 p-2.5 border border-border flex items-center justify-between">
                <span className="font-semibold text-foreground">Publication Scope:</span>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 cursor-pointer font-medium">
                    <input
                      type="radio"
                      checked={jobScope === 'internal'}
                      onChange={() => setJobScope('internal')}
                    />
                    Direct AI WorkHub Project
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer font-medium">
                    <input
                      type="radio"
                      checked={jobScope === 'external'}
                      onChange={() => setJobScope('external')}
                    />
                    External Aggregated Listing
                  </label>
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="font-semibold text-foreground">Job Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Hindi Prompt Evaluator & Safety Lead"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground">Hiring Organization / Source</label>
                <input
                  type="text"
                  required
                  value={sourceName}
                  onChange={(e) => setSourceName(e.target.value)}
                  placeholder="e.g. Outlier AI, Acme Systems"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground">AI Job Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AiJobCategory)}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2"
                >
                  {AI_JOB_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-foreground">Compensation / Budget</label>
                <input
                  type="text"
                  required
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="e.g. ₹8,500 / batch or $22/hr"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground">Primary Language</label>
                <input
                  type="text"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  placeholder="e.g. Hindi, Bengali, Tamil"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground">Key Skills (comma-separated)</label>
                <input
                  type="text"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder="e.g. RLHF, Red-Teaming, Translation"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground">Location / Work Mode</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Remote (India) or Hybrid"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>
            </div>

            {jobScope === 'external' && (
              <div>
                <label className="font-semibold text-foreground">Original Provider Canonical URL</label>
                <input
                  type="url"
                  value={canonicalUrl}
                  onChange={(e) => setCanonicalUrl(e.target.value)}
                  placeholder="https://outlier.ai/expert-onboarding"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>
            )}

            <div>
              <label className="font-semibold text-foreground">Role Scope &amp; Evaluation Rubric</label>
              <textarea
                rows={3}
                required
                value={blurb}
                onChange={(e) => setBlurb(e.target.value)}
                placeholder="Specify the deliverable rubric, guidelines, truthfulness threshold, and gold standards required..."
                className="mt-1 w-full rounded-md border border-input bg-background p-2.5"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-input px-4 py-2 hover:bg-secondary font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-md bg-electric px-5 py-2 font-bold text-electric-foreground hover:bg-electric/90 disabled:opacity-50"
              >
                {submitting ? <Loader2 className="size-3.5 animate-spin" /> : <PlusCircle className="size-3.5" />}
                Publish Opportunity Live
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: EXCEL / CSV BULK UPLOAD */}
        {activeTab === 'excel' && (
          <div className="mt-4 space-y-4 text-xs">
            <div className="rounded-xl border border-dashed border-electric/50 bg-electric/5 p-6 text-center">
              <FileSpreadsheet className="size-10 text-electric mx-auto mb-2" />
              <h3 className="font-bold text-sm text-foreground">Drag &amp; Drop Excel or CSV File</h3>
              <p className="text-muted-foreground mt-1 max-w-sm mx-auto">
                Supports formatted <strong>.xlsx</strong>, <strong>.xls</strong>, and <strong>.csv</strong> spreadsheets.
              </p>

              <div className="mt-4 flex items-center justify-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFileUpload(e.target.files[0])
                    }
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-electric px-4 py-2 font-bold text-electric-foreground hover:bg-electric/90 shadow-sm"
                >
                  <Upload className="size-3.5" />
                  Browse Spreadsheet (.xlsx / .csv)
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-1.5 rounded-md border border-input bg-card px-3.5 py-2 font-semibold hover:bg-secondary text-foreground"
                >
                  <Download className="size-3.5" />
                  Download Excel Template
                </button>
              </div>

              {fileName && (
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="size-3.5" />
                  Selected File: {fileName} ({parsedRows.length} rows loaded)
                </div>
              )}
            </div>

            {/* Parsed Preview Table */}
            {parsedRows.length > 0 && (
              <div className="rounded-xl border border-border bg-card p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-foreground">
                    Parsed Preview ({parsedRows.length} Jobs Ready for Ingestion)
                  </span>
                  <span className="text-[0.6875rem] text-muted-foreground">First 4 rows displayed</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[0.6875rem]">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="pb-1.5 font-semibold">Title</th>
                        <th className="pb-1.5 font-semibold">Category</th>
                        <th className="pb-1.5 font-semibold">Language</th>
                        <th className="pb-1.5 font-semibold">Budget</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {parsedRows.slice(0, 4).map((row, idx) => (
                        <tr key={idx} className="py-1.5">
                          <td className="py-1.5 font-bold truncate max-w-[180px]">
                            {row.title || row.Title || row['Job Title']}
                          </td>
                          <td className="py-1.5 text-muted-foreground">
                            {row.category || row.Category || 'AI Training'}
                          </td>
                          <td className="py-1.5">
                            {row.language || row.Language || 'Hindi'}
                          </td>
                          <td className="py-1.5 font-semibold text-foreground">
                            {row.budget || row.Budget || '₹8,000 / batch'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 flex items-center justify-end gap-2 border-t border-border pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setParsedRows([])
                      setFileName(null)
                    }}
                    className="rounded-md border border-input px-3 py-1.5 font-semibold hover:bg-secondary"
                  >
                    Clear File
                  </button>
                  <button
                    type="button"
                    disabled={importing}
                    onClick={handleBulkImport}
                    className="inline-flex items-center gap-1.5 rounded-md bg-electric px-4 py-1.5 font-bold text-electric-foreground hover:bg-electric/90 disabled:opacity-50"
                  >
                    {importing ? <Loader2 className="size-3.5 animate-spin" /> : <Upload className="size-3.5" />}
                    Confirm &amp; Ingest All {parsedRows.length} Jobs
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: API INTEGRATION FEED CONNECTOR */}
        {activeTab === 'api' && (
          <div className="mt-4 space-y-3.5 text-xs">
            <div className="rounded-xl border border-electric/30 bg-electric/5 p-3.5 text-muted-foreground leading-relaxed">
              <p className="font-bold text-foreground flex items-center gap-1.5 mb-1">
                <Globe className="size-3.5 text-electric" />
                Live Partner REST API &amp; Webhook Synchronization
              </p>
              Connect an authorized ATS endpoint, RSS feed, or JSON job distribution stream (Greenhouse, Lever, Outlier API). Synchronized listings will appear in real time on AI WorkHub.
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="font-semibold text-foreground">REST API Endpoint URL</label>
                <input
                  type="url"
                  value={apiEndpoint}
                  onChange={(e) => setApiEndpoint(e.target.value)}
                  placeholder="https://api.partner.com/v1/jobs"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-[0.6875rem]"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground">Source Provider Name</label>
                <input
                  type="text"
                  value={apiSourceName}
                  onChange={(e) => setApiSourceName(e.target.value)}
                  placeholder="e.g. Outlier AI Public Feed"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground">Sync Frequency</label>
                <select
                  value={apiSyncFrequency}
                  onChange={(e) => setApiSyncFrequency(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2"
                >
                  <option value="15">Every 15 minutes</option>
                  <option value="30">Every 30 minutes (Standard)</option>
                  <option value="60">Every 1 hour</option>
                  <option value="120">Every 2 hours</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="font-semibold text-foreground">
                  Authorization Header / API Bearer Token (Optional)
                </label>
                <input
                  type="password"
                  value={apiAuthToken}
                  onChange={(e) => setApiAuthToken(e.target.value)}
                  placeholder="Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-[0.6875rem]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-input px-4 py-2 hover:bg-secondary font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={apiTesting}
                onClick={handleTestApiSync}
                className="inline-flex items-center gap-1.5 rounded-md bg-electric px-5 py-2 font-bold text-electric-foreground hover:bg-electric/90 disabled:opacity-50"
              >
                {apiTesting ? <Loader2 className="size-3.5 animate-spin" /> : <LinkIcon className="size-3.5" />}
                Connect &amp; Test Live Sync
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
