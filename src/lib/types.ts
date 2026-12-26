/**
 * AI WorkHub Enterprise Data Models & Type Definitions
 */

export type UserRole = 'trainer' | 'recruiter' | 'admin'

export interface UserProfile {
  id: string
  email: string
  fullName: string
  role: UserRole
  avatarUrl?: string
  headline?: string
  languages?: string[]
  primarySkill?: string
  companyName?: string
  verified: boolean
  rating?: number
  tasksCompleted?: number
  earningsTotal?: number
  availableBalance?: number
  hourlyRate?: number
  ssoProvider?: 'email' | 'google' | 'okta'
  oktaDomain?: string
  slackWebhookUrl?: string
  slackChannel?: string
  createdAt: string
  updatedAt?: string
}

export interface ExternalJobRequisition {
  id: string
  title: string
  company: string
  companyId: string
  sourcePlatform: string
  sourceUrl: string
  applicationUrl: string
  workType: 'RLHF Evaluation' | 'Audio Transcription' | 'Annotation & Bounding' | 'Prompt Engineering' | 'Fact-Checking' | 'Multilingual Translation' | 'Safety & Red Teaming'
  language: string
  secondaryLanguages?: string[]
  compensation: string
  hourlyRateUsd?: number
  location: string
  isRemote: boolean
  experienceLevel: 'Entry' | 'Intermediate' | 'Expert'
  description: string
  rubricGuidelines: string[]
  skillsTestRequired: string
  estimatedHoursPerWeek: string
  postedDate: string
  status: 'Open' | 'Active' | 'Filling Fast'
  isVerified: boolean
  isExternal: boolean
}

export interface CandidateApplication {
  id: string
  jobId: string
  jobTitle: string
  company: string
  candidateName: string
  candidateEmail: string
  candidatePhone?: string
  languages: string[]
  experienceYears: number
  resumeUrl?: string
  resumeSummary?: string
  portfolioUrl?: string
  status: 'submitted' | 'under_review' | 'shortlisted' | 'interview_scheduled' | 'hired'
  submittedAt: string
}

export interface ScheduledInterview {
  id: string
  candidateName: string
  candidateEmail: string
  roleTitle: string
  scheduledAt: string
  durationMinutes: number
  meetingProvider: 'zoom' | 'google_meet'
  meetingUrl: string
  calendarLink: string
  notes?: string
}
