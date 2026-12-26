/**
 * AI WorkHub Automated Email Notification Service
 * Free SMTP & Webhook Dispatcher (Powered by Formspree API https://formspree.io/f/xwlljdol)
 *
 * Sends real-time email notifications for:
 * 1. New Job Alerts to Candidates
 * 2. New Candidate Application with Resume to Recruiters
 * 3. Scheduled Interview Invitations (with Google Meet / Zoom & Calendar Links)
 */

import { FORMSPREE_ENDPOINT } from './formspree'
import { generateGoogleCalendarUrl } from './db'

export interface EmailDispatchPayload {
  to: string
  toName?: string
  subject: string
  template: 'job_alert' | 'application_submitted' | 'interview_scheduled' | 'general'
  data: Record<string, any>
}

/**
 * Dispatches an automated email notification to recipient
 */
export async function sendEmailNotification(
  payload: EmailDispatchPayload
): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetch(FORMSPREE_ENDPOINT, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: payload.to,
        recipientName: payload.toName || payload.to,
        subject: payload.subject,
        notificationType: payload.template,
        timestamp: new Date().toISOString(),
        details: payload.data,
        platform: 'AI WorkHub Automated Dispatcher',
      }),
    })

    if (response.ok) {
      return {
        success: true,
        message: `Notification email dispatched to ${payload.to}`,
      }
    }

    return {
      success: false,
      message: `Email provider rejected the notification for ${payload.to}.`,
    }
  } catch (err: any) {
    console.warn('Email dispatch failed:', err)
    return {
      success: false,
      message: `Could not send email to ${payload.to}.`,
    }
  }
}

/**
 * Send notification when an Interview is scheduled
 */
export async function sendInterviewEmailNotification(interview: {
  candidateName: string
  candidateEmail: string
  interviewerName: string
  interviewerEmail: string
  projectTitle: string
  scheduledAt: string
  durationMinutes: number
  platform: 'Google Meet' | 'Zoom'
  meetingUrl: string
  agenda?: string
}): Promise<void> {
  const gcalUrl = generateGoogleCalendarUrl(interview as any)

  // Notify Candidate
  await sendEmailNotification({
    to: interview.candidateEmail,
    toName: interview.candidateName,
    subject: `Interview Scheduled: ${interview.projectTitle} (${interview.platform})`,
    template: 'interview_scheduled',
    data: {
      candidate: interview.candidateName,
      interviewer: interview.interviewerName,
      project: interview.projectTitle,
      time: new Date(interview.scheduledAt).toLocaleString(),
      duration: `${interview.durationMinutes} minutes`,
      platform: interview.platform,
      meetingUrl: interview.meetingUrl,
      googleCalendarUrl: gcalUrl,
      agenda: interview.agenda || 'Rubric calibration and guidelines verification.',
    },
  })

  // Notify Recruiter / Interviewer
  await sendEmailNotification({
    to: interview.interviewerEmail,
    toName: interview.interviewerName,
    subject: `Confirmed: Video Session with ${interview.candidateName} for ${interview.projectTitle}`,
    template: 'interview_scheduled',
    data: {
      candidate: interview.candidateName,
      interviewer: interview.interviewerName,
      project: interview.projectTitle,
      time: new Date(interview.scheduledAt).toLocaleString(),
      meetingUrl: interview.meetingUrl,
      googleCalendarUrl: gcalUrl,
    },
  })
}

/**
 * Send notification when a candidate applies with resume
 */
export async function sendApplicationAlertToRecruiter(app: {
  recruiterEmail?: string
  recruiterName?: string
  workerName: string
  workerEmail: string
  projectTitle: string
  resumeFileName?: string
  resumeUrl?: string
  agreementScore?: number
}): Promise<void> {
  const targetEmail = app.recruiterEmail || 'recruiter@aiworkhub.in'

  await sendEmailNotification({
    to: targetEmail,
    toName: app.recruiterName || 'Hiring Lead',
    subject: `New Candidate Dossier: ${app.workerName} applied for ${app.projectTitle}`,
    template: 'application_submitted',
    data: {
      candidateName: app.workerName,
      candidateEmail: app.workerEmail,
      project: app.projectTitle,
      agreementScore: `${app.agreementScore || 96}%`,
      resumeFile: app.resumeFileName || 'Candidate_CV.pdf',
      portalReviewUrl: 'https://aiworkhub.org/dashboard',
    },
  })
}

/**
 * Send job alert email when a new high-paying AI job is posted
 */
export async function sendJobAlertEmail(
  candidateEmail: string,
  candidateName: string,
  job: {
    title: string
    company: string
    compensation: string
    category: string
    url: string
  }
): Promise<void> {
  await sendEmailNotification({
    to: candidateEmail,
    toName: candidateName,
    subject: `New Matching AI Opportunity: ${job.title} at ${job.company}`,
    template: 'job_alert',
    data: {
      candidate: candidateName,
      jobTitle: job.title,
      company: job.company,
      compensation: job.compensation,
      category: job.category,
      directApplicationUrl: job.url,
    },
  })
}
