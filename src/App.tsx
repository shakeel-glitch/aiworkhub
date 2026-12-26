import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { Toaster, toast } from 'sonner'
import Home from '@/pages/Home'
import { Meta, SiteJsonLd } from '@/components/Meta'
import { SiteFooter, SiteHeader } from '@/components/SiteShell'
import { AuthProvider } from '@/contexts/AuthContext'
import { initNativeMobileBridge } from '@/lib/nativeBridge'
import { watchPublicJobs } from '@/lib/externalJobs'

// Routes are code-split so the first paint carries only the landing page.
const FindJobs = lazy(() => import('@/pages/FindJobs'))
const BecomeTrainer = lazy(() => import('@/pages/BecomeTrainer'))
const HireTrainers = lazy(() => import('@/pages/HireTrainers'))
const Academy = lazy(() => import('@/pages/Academy'))
const Solutions = lazy(() => import('@/pages/Solutions'))
const Dashboard = lazy(() => import('@/pages/Dashboard'))
const JobDetail = lazy(() => import('@/pages/JobDetail'))
const Trust = lazy(() => import('@/pages/Trust'))
const Privacy = lazy(() => import('@/pages/Privacy'))
const Help = lazy(() => import('@/pages/Help'))
const Auth = lazy(() => import('@/pages/Auth'))
const NotFound = lazy(() => import('@/pages/NotFound'))

/* The shell is a sticky top bar and a footer around every route; each page owns
   its own `main`, so there is exactly one landmark per route. */
export default function App() {
  useEffect(() => {
    return initNativeMobileBridge()
  }, [])

  useEffect(() => {
    return watchPublicJobs()
  }, [])

  useEffect(() => {
    const onNewJobs = (event: Event) => {
      const added = (event as CustomEvent<{ added?: number }>).detail?.added || 0
      if (added > 0) {
        toast.success(`${added} new career-page ${added === 1 ? 'role' : 'roles'} added.`)
      }
    }
    window.addEventListener('aiwh:public_jobs_refreshed', onNewJobs)
    return () => window.removeEventListener('aiwh:public_jobs_refreshed', onNewJobs)
  }, [])

  return (
    <AuthProvider>
      <div className="flex min-h-dvh flex-col">
        <Toaster position="top-right" richColors closeButton />
        <SiteJsonLd />
        <SiteHeader />
      <div className="flex-1">
        <Suspense
          fallback={<div className="px-gutter py-24 text-sm text-muted-foreground">Loading…</div>}
        >
          <Routes>
            <Route
              index
              element={
                <>
                  <Meta
                    path="/"
                    title="AI WorkHub — human talent for AI training"
                    description="Companies post AI training roles. Trainers apply with an account. Posting, applying, and using the desk are free."
                    socialTitle="Powering AI with human intelligence"
                    socialDescription="Post an AI training role or apply with your account. AI WorkHub does not charge a fee."
                  />
                  <Home />
                </>
              }
            />
            <Route
              path="find-jobs"
              element={
                <>
                  <Meta
                    path="/find-jobs"
                    title="AI training jobs — AI WorkHub"
                    description="Open roles posted by companies on AI WorkHub, plus career-page roles copied from public employer boards. Apply with your account or on the employer site."
                    socialTitle="AI training jobs"
                    socialDescription="Search open AI training roles and public career-page listings. Pay is shown only when the employer published it."
                  />
                  <FindJobs />
                </>
              }
            />
            <Route
              path="become-trainer"
              element={
                <>
                  <Meta
                    path="/become-trainer"
                    title="Become an AI trainer — AI WorkHub"
                    description="Create a trainer account, apply to roles companies post, and open career-page listings on the employer’s site."
                    socialTitle="Become an AI trainer"
                    socialDescription="An account, applications you send, and career-page links. No skills test and no assigned batches."
                  />
                  <BecomeTrainer />
                </>
              }
            />
            <Route
              path="hire-trainers"
              element={
                <>
                  <Meta
                    path="/hire-trainers"
                    title="Hire AI trainers — AI WorkHub"
                    description="Create a company account, post an AI training role, and review applications from trainers who signed in."
                    socialTitle="Hire AI trainers"
                    socialDescription="Post a role and review applications from trainer accounts."
                  />
                  <HireTrainers />
                </>
              }
            />
            <Route
              path="academy"
              element={
                <>
                  <Meta
                    path="/academy"
                    title="The Academy — AI WorkHub"
                    description="Short courses you can mark complete. A completion record stays on this device and does not unlock jobs."
                    socialTitle="Academy courses"
                    socialDescription="Course records on this device. They are not a credential a company is required to trust."
                  />
                  <Academy />
                </>
              }
            />
            <Route
              path="solutions"
              element={
                <>
                  <Meta
                    path="/solutions"
                    title="AI data services — AI WorkHub"
                    description="Work types a company can name on a role: annotation, evaluation, transcription, localisation, and red teaming. AI WorkHub stores the post and the applications."
                    socialTitle="Work types you can post"
                    socialDescription="Name the work on a role. Trainers apply. There is no separate review team."
                  />
                  <Solutions />
                </>
              }
            />
            <Route path="pricing" element={<Navigate to="/" replace />} />
            <Route
              path="job/:jobId"
              element={
                <>
                  <Meta
                    path="/job"
                    title="AI Opportunity Details & Rubric — AI WorkHub"
                    description="The role title, the employer, and the apply link published on that employer’s career page."
                    socialTitle="Role details"
                    socialDescription="Read the listing, then apply on the employer’s site or to a role posted here."
                  />
                  <JobDetail />
                </>
              }
            />
            <Route
              path="dashboard"
              element={
                <>
                  <Meta
                    path="/dashboard"
                    title="Your desk — AI WorkHub"
                    description="Trainer applications, recruiter review, and admin tools. This page is not indexed."
                    noindex
                    socialTitle="AI WorkHub Dashboard & Portals"
                    socialDescription="Real-time portals for trainers, recruiters and administrators powered by Firebase and the External AI Job Aggregator Engine."
                  />
                  <Dashboard />
                </>
              }
            />
            <Route
              path="trust"
              element={
                <>
                  <Meta
                    path="/trust"
                    title="Verification, quality and data protection — AI WorkHub"
                    description="What an account stores, who can see an application, and what this product does not check."
                    socialTitle="Accounts and data"
                    socialDescription="Firebase sign-in, application records, and no identity-document check."
                  />
                  <Trust />
                </>
              }
            />
            <Route
              path="privacy"
              element={
                <>
                  <Meta
                    path="/privacy"
                    title="Privacy Policy & Account Deletion — AI WorkHub"
                    description="Privacy policy, Android app data practices, and account deletion workflow for AI WorkHub."
                    socialTitle="Privacy Policy & Account Deletion"
                    socialDescription="How AI WorkHub handles personal data across Web and Android, plus self-service account deletion."
                  />
                  <Privacy />
                </>
              }
            />
            <Route
              path="help"
              element={
                <>
                  <Meta
                    path="/help"
                    title="Help and reporting — AI WorkHub"
                    description="Answers about applications, and how to report a role that asked for a password or a payment."
                    socialTitle="Help, documentation and reporting"
                    socialDescription="Search the help centre, or report a project. Safety reports are read first."
                  />
                  <Help />
                </>
              }
            />
            {/* 1. AI Trainer Dedicated Logins */}
            <Route
              path="login/trainer"
              element={
                <>
                  <Meta
                    path="/login/trainer"
                    title="AI Trainer Sign In — AI WorkHub"
                    description="Sign into the AI Trainer Portal to find AI evaluation jobs, track applications, and view real-time earnings."
                  />
                  <Auth mode="login" forcedRole="worker" />
                </>
              }
            />
            <Route
              path="signup/trainer"
              element={
                <>
                  <Meta
                    path="/signup/trainer"
                    title="Create a trainer account — AI WorkHub"
                    description="Register as an AI Data Annotator, Audio Transcriber, or Model Evaluation Specialist."
                  />
                  <Auth mode="signup" forcedRole="worker" />
                </>
              }
            />
            <Route path="trainer/login" element={<Auth mode="login" forcedRole="worker" />} />

            {/* 2. Recruiter / Employer Dedicated Logins */}
            <Route
              path="login/recruiter"
              element={
                <>
                  <Meta
                    path="/login/recruiter"
                    title="Recruiter Hiring Desk Sign In — AI WorkHub"
                    description="Sign into the Recruiter Desk to review candidate resumes, post AI training requisitions, and schedule interviews."
                  />
                  <Auth mode="login" forcedRole="company" />
                </>
              }
            />
            <Route
              path="signup/recruiter"
              element={
                <>
                  <Meta
                    path="/signup/recruiter"
                    title="Register as an Employer & Recruiter — AI WorkHub"
                    description="Create a company account to post a role and review applications."
                  />
                  <Auth mode="signup" forcedRole="company" />
                </>
              }
            />
            <Route path="recruiter/login" element={<Auth mode="login" forcedRole="company" />} />

            {/* 3. Administrator Dedicated Login */}
            <Route
              path="login/admin"
              element={
                <>
                  <Meta
                    path="/login/admin"
                    title="Platform Administrator Console — AI WorkHub"
                    description="Root access to platform source aggregators, account audits, and system configuration."
                  />
                  <Auth mode="login" forcedRole="admin" />
                </>
              }
            />
            <Route path="admin/login" element={<Auth mode="login" forcedRole="admin" />} />

            {/* Universal Login & Signup Hub */}
            <Route
              path="login"
              element={
                <>
                  <Meta
                    path="/login"
                    title="Sign in — AI WorkHub"
                    description="Sign in to your AI WorkHub account as an AI Trainer, Recruiter or Platform Administrator."
                    socialTitle="Sign in to AI WorkHub"
                    socialDescription="Access your personalized workspace, batches, posted jobs, or aggregator engine."
                  />
                  <Auth mode="login" />
                </>
              }
            />
            <Route
              path="signup"
              element={
                <>
                  <Meta
                    path="/signup"
                    title="Create an account — AI WorkHub"
                    description="Create an AI Trainer, Recruiter or Admin account on AI WorkHub. Syncs directly with Firebase."
                    socialTitle="Create an AI WorkHub account"
                    socialDescription="A trainer account or a company account. Applications stay with the person who sent them."
                  />
                  <Auth mode="signup" />
                </>
              }
            />
            <Route
              path="*"
              element={
                <>
                  <Meta
                    path="/404"
                    title="Page not found — AI WorkHub"
                    description="This address does not exist. Every real page on AI WorkHub is one link away."
                    socialTitle="Page not found"
                    socialDescription="This address on AI WorkHub does not exist."
                    noindex
                  />
                  <NotFound />
                </>
              }
            />
          </Routes>
        </Suspense>
      </div>
      <SiteFooter />
    </div>
  </AuthProvider>
  )
}
