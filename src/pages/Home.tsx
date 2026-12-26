import { Link } from 'react-router'
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BrainCircuit,
  Check,
  Clock,
  Eye,
  FileSearch,
  Languages,
  Lock,
  MessagesSquare,
  ShieldCheck,
  Star,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react'
import { Brand } from '@/components/Brand'
import { Faq } from '@/components/Faq'
import { HeroShowcase } from '@/components/HeroShowcase'
import { JobGrid } from '@/components/JobGrid'
import { WorkflowDiagram } from '@/components/WorkflowDiagram'
import {
  Carousel,
  DiscoveryBand,
  EmptyState,
  Eyebrow,
  RevealList,
  Section,
  TeamView,
  TinyBars,
  VerificationCard,
  WalletPanel,
  workTypes,
} from '@/components/Sections'
import { cn } from '@/lib/utils'

const steps = [
  { title: 'Create an account', body: 'Sign up as a trainer or a company. The account is yours in Firebase.' },
  { title: 'Post or apply', body: 'Companies publish a role. Trainers apply with the profile on their account.' },
  { title: 'Review', body: 'The company shortlists, adds a real meeting link, or accepts the application.' },
  { title: 'Record', body: 'Accepted work stays on the record. Using AI WorkHub is free.' },
]

const trainerBenefits = [
  { icon: Wallet, title: 'Accepted work is recorded', body: 'When a company accepts you, the role is saved on your record. AI WorkHub does not charge a fee.' },
  { icon: Clock, title: 'You choose the role', body: 'Apply only to the listing you open. Nothing is assigned to you.' },
  { icon: Languages, title: 'Work in your language', body: 'Put Hindi, Tamil, Telugu, Marathi, Bengali, English, or another language on the application.' },
  { icon: TrendingUp, title: 'A record that follows you', body: 'Each application stays on your account. The company sets the status.' },
]

const companyBenefits = [
  { icon: BadgeCheck, title: 'Applicants are real accounts', body: 'Each application is tied to the trainer who signed in. There is no guest profile and no shared demo login.' },
  { icon: ShieldCheck, title: 'Your applicants only', body: 'The desk lists applications to roles this company account posted.' },
  { icon: Languages, title: 'The language they wrote', body: 'You see the languages on the application. They are not tested here.' },
  { icon: FileSearch, title: 'A paper trail', body: 'The role text, the application, and the status you set stay together.' },
]

const guarantees = [
  { icon: Eye, title: 'The role text is what you post', body: 'Applicants read the description and budget you save. The site does not add a rubric.' },
  { icon: MessagesSquare, title: 'You make the decision', body: 'Shortlist, add a meeting link, accept, or reject. There is no delivery lead in between.' },
  { icon: Lock, title: 'Accounts stay separate', body: 'A trainer sees their own applications. A company sees applications to its roles.' },
  { icon: Clock, title: 'Career pages update on their own', body: 'A new public role appears when an employer posts it, not on a timer.' },
]

export default function Home() {
  return (
    <main>
      {/* ── Hero: the illustration, the claim, both doors in. ────────────── */}
      <section aria-labelledby="hero-heading" className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(46% 56% at 82% 26%, color-mix(in oklch, var(--violet) 16%, transparent), transparent 72%), radial-gradient(52% 52% at 10% 4%, color-mix(in oklch, var(--electric) 14%, transparent), transparent 70%)',
          }}
        />
        <div className="relative mx-auto grid w-full max-w-content items-center gap-10 px-gutter pt-8 pb-14 lg:grid-cols-[0.92fr_1.08fr] lg:gap-10 lg:pt-12 lg:pb-16">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-3 py-1.5 text-[0.6875rem] font-bold tracking-[0.1em] uppercase backdrop-blur">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-electric" />
              Find work, or post a role
            </p>
            <h1
              id="hero-heading"
              className="mt-5 text-[length:var(--hero-mobile)] leading-[var(--heading-line)] md:text-[length:var(--hero-size)]"
            >
              Find AI work, or post a role.
            </h1>
            <p className="mt-5 max-w-lg text-[1.0625rem] leading-relaxed text-muted-foreground">
              Browse jobs on this site and on employer career pages. Create an account to apply, or post a role and read the applications.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/find-jobs"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-electric px-5 text-[0.9375rem] font-semibold text-electric-foreground shadow-raised transition-transform duration-[var(--motion-fast)] ease-[var(--ease-out)] hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                Find a job
                <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />
              </Link>
              <Link
                to="/hire-trainers"
                className="inline-flex min-h-12 items-center justify-center rounded-md border border-foreground/25 bg-card/80 px-5 text-[0.9375rem] font-semibold backdrop-blur transition-colors hover:border-foreground/50"
              >
                Post a role
              </Link>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[0.8125rem] text-muted-foreground">
              {['Real accounts', 'Posted roles', 'Tracked applications'].map((l) => (
                <li key={l} className="flex items-center gap-1.5">
                  <BadgeCheck className="size-3.5 text-electric" strokeWidth={2} aria-hidden="true" />
                  {l}
                </li>
              ))}
            </ul>
          </div>

          <HeroShowcase />
        </div>
      </section>

      {/* ── What an AI team can hand over: the eight work types. ─────────── */}
      <Section ground="band" labelledBy="services-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Eyebrow>Services for AI companies</Eyebrow>
            <h2 id="services-heading" className="mt-3 max-w-lg text-[clamp(1.75rem,3.2vw,2.6rem)]">
              Eight kinds of human work, one review standard
            </h2>
          </div>
          <Link
            to="/solutions"
            className="inline-flex min-h-11 items-center gap-1.5 text-[0.875rem] font-semibold underline underline-offset-4 hover:text-muted-foreground"
          >
            All solutions
            <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
        <RevealList count={workTypes.length} className="mt-8 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {(i, active) => {
            const w = workTypes[i]
            return (
              <div
                key={w.name}
                className={cn(
                  'group bg-card p-5 transition-colors hover:bg-background',
                  active ? 'motion-safe:animate-[rise-in_var(--motion-slow)_var(--ease-out)_both]' : 'motion-safe:opacity-0'
                )}
              >
                <w.icon className="size-5 text-electric" strokeWidth={2} aria-hidden="true" />
                <h3 className="mt-3 text-[0.9375rem] leading-snug font-extrabold">{w.name}</h3>
                <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted-foreground">{w.body}</p>
              </div>
            )
          }}
        </RevealList>
      </Section>

      {/* ── The four steps, on navy. ─────────────────────────────────────── */}
      <Section ground="navy" labelledBy="steps-heading">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-14">
          <div>
            <Eyebrow onDark>How it works</Eyebrow>
            <h2 id="steps-heading" className="mt-3 text-[clamp(1.75rem,3.2vw,2.6rem)]">
              Four steps, from an account to a decision
            </h2>
            <p className="mt-3 max-w-sm text-[0.9375rem] text-primary-foreground/75">
              Create an account, post or apply, then the company sets the status. Accepted work is recorded on a ledger.
            </p>
            <Link
              to="/become-trainer"
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-md bg-electric px-5 text-[0.875rem] font-semibold text-electric-foreground"
            >
              Start step one
              <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />
            </Link>
          </div>
          <ol className="grid gap-3 sm:grid-cols-2">
            {steps.map((s, i) => (
              <li key={s.title} className="rounded-lg border border-primary-foreground/15 bg-primary-foreground/[0.06] p-4">
                <span className="grid size-8 place-items-center rounded-md bg-electric text-[0.75rem] font-extrabold text-electric-foreground tabular-nums">
                  {i + 1}
                </span>
                <p className="mt-3 text-[1rem] font-extrabold">{s.title}</p>
                <p className="mt-1 text-[0.8125rem] leading-relaxed text-primary-foreground/70">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      {/* ── Discovery: categories and a live search. ─────────────────────── */}
      <Section labelledBy="discovery-heading">
        <div id="discovery-heading" className="sr-only">
          Find the kind of work you can do
        </div>
        <DiscoveryBand />
      </Section>

      {/* ── The live-looking feed, on the grey band. ─────────────────────── */}
      <Section ground="band" labelledBy="feed-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Eyebrow>Examples</Eyebrow>
            <h2 id="feed-heading" className="mt-3 max-w-lg text-[clamp(1.75rem,3.2vw,2.6rem)]">
              The shape of a project on AI WorkHub
            </h2>
          </div>
          <Link
            to="/find-jobs"
            className="inline-flex min-h-11 items-center gap-1.5 text-[0.875rem] font-semibold underline underline-offset-4 hover:text-muted-foreground"
          >
            Browse projects
            <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-7">
          <JobGrid limit={6} showSearch={false} />
        </div>
      </Section>

      {/* ── For trainers: the wallet as software, not bullets alone. ─────── */}
      <Section labelledBy="trainers-heading">
        <div className="grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-14">
          <div className="order-2 lg:order-1">
            <div className="relative">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-3 -z-10 rounded-2xl opacity-60 blur-2xl"
                style={{
                  background:
                    'linear-gradient(140deg, color-mix(in oklch, var(--electric) 26%, transparent), color-mix(in oklch, var(--violet) 22%, transparent))',
                }}
              />
              <WalletPanel />
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-border bg-card p-4">
                  <p className="font-display text-[1.5rem] leading-none font-extrabold">₹0</p>
                  <p className="mt-1 text-[0.75rem] leading-snug text-muted-foreground">held back for corrections</p>
                </div>
                <div className="rounded-lg border border-border bg-card p-4">
                  <p className="flex items-center gap-1.5 text-[0.75rem] font-semibold">
                    <Star className="size-3.5 text-electric" strokeWidth={2} aria-hidden="true" />
                    Quality score
                  </p>
                  <TinyBars values={[71, 78, 84, 88, 91, 94]} label="Six batches" className="mt-2" />
                </div>
              </div>
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <Eyebrow>For AI trainers</Eyebrow>
            <h2 id="trainers-heading" className="mt-3 text-[clamp(1.75rem,3.2vw,2.6rem)]">
              A named trainer with a record, not an anonymous batch of clicks
            </h2>
            <ul className="mt-6 space-y-4">
              {trainerBenefits.map((b) => (
                <li key={b.title} className="flex gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-md bg-secondary text-foreground">
                    <b.icon className="size-4" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[0.9375rem] font-bold">{b.title}</p>
                    <p className="mt-0.5 max-w-sm text-[0.8125rem] leading-relaxed text-muted-foreground">{b.body}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/become-trainer"
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-foreground px-5 text-[0.875rem] font-semibold text-background transition-opacity hover:opacity-90"
              >
                Register as a trainer
                <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />
              </Link>
              <Link
                to="/academy"
                className="inline-flex min-h-11 items-center rounded-md border border-input px-5 text-[0.875rem] font-semibold transition-colors hover:bg-secondary"
              >
                See the Academy
              </Link>
            </div>
          </div>
        </div>
      </Section>

      {/* ── For companies, mirrored. ─────────────────────────────────────── */}
      <Section ground="band" labelledBy="companies-heading">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-14">
          <div>
            <Eyebrow>For companies</Eyebrow>
            <h2 id="companies-heading" className="mt-3 text-[clamp(1.75rem,3.2vw,2.6rem)]">
              Post a role. Read who applied.
            </h2>
            <p className="mt-3 max-w-md text-muted-foreground">
              A company account publishes the role. Trainers apply with their accounts. You set the status on your desk.
            </p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {companyBenefits.map((b) => (
                <li key={b.title} className="rounded-lg border border-border bg-card p-4">
                  <b.icon className="size-4 text-electric" strokeWidth={2} aria-hidden="true" />
                  <p className="mt-2 text-[0.875rem] font-bold">{b.title}</p>
                  <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">{b.body}</p>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/hire-trainers"
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-electric px-5 text-[0.875rem] font-semibold text-electric-foreground transition-colors hover:bg-electric/90"
              >
                Post a project
                <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <TeamView />
        </div>
      </Section>

      {/* ── The workflow, drawn. ─────────────────────────────────────────── */}
      <Section labelledBy="workflow-heading">
        <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:items-center lg:gap-14">
          <div>
            <Eyebrow>The platform</Eyebrow>
            <h2 id="workflow-heading" className="mt-3 text-[clamp(1.75rem,3.2vw,2.6rem)]">
              One record, from application to acceptance
            </h2>
            <p className="mt-3 max-w-sm text-muted-foreground">
              The same five stages on every project, whether a company hired one trainer or a delivery lead ran the
              whole batch.
            </p>
            <Link
              to="/dashboard"
              className="mt-5 inline-flex min-h-11 items-center gap-1.5 text-[0.875rem] font-semibold underline underline-offset-4 hover:text-muted-foreground"
            >
              See the dashboard preview
              <ArrowUpRight className="size-4" strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
          <WorkflowDiagram />
        </div>
      </Section>

      {/* ── Trust: the verification card and a checked panel. ────────────── */}
      <Section ground="band" labelledBy="trust-heading">
        <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-14">
          <div>
            <Eyebrow>Trust and security</Eyebrow>
            <h2 id="trust-heading" className="mt-3 text-[clamp(1.75rem,3.2vw,2.6rem)]">
              An account is an account
            </h2>
            <p className="mt-3 max-w-lg text-muted-foreground">
              Sign-in is Firebase Authentication. The profile a company reads is the one the trainer submitted. There is no identity-document check and no agreement score.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                ['What is stored', 'Name, email, languages, the note, and the applications. No identity document.'],
                ['What is not scored', 'The company sets the application status. Nothing calculates agreement.'],
                ['Sign-in', 'Firebase Authentication. Rules in the repository must be deployed before other browsers see the same cloud records.'],
              ].map(([t, b]) => (
                <li key={t} className="flex gap-3 border-b border-border pb-3 last:border-0">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-electric" strokeWidth={2} aria-hidden="true" />
                  <div>
                    <p className="text-[0.9375rem] font-bold">{t}</p>
                    <p className="text-[0.8125rem] text-muted-foreground">{b}</p>
                  </div>
                </li>
              ))}
            </ul>
            <Link
              to="/trust"
              className="mt-5 inline-flex min-h-11 items-center gap-1.5 rounded-md border border-input bg-card px-4 text-[0.8125rem] font-semibold transition-colors hover:bg-background"
            >
              Read the trust and data page
              <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
          <VerificationCard />
        </div>
      </Section>

      {/* ── The pre-project Academy, one card at a time. ─────────────────── */}
      <Section labelledBy="academy-heading">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-14">
          <div>
            <Eyebrow>Before the first project</Eyebrow>
            <h2 id="academy-heading" className="mt-3 text-[clamp(1.75rem,3.2vw,2.6rem)]">
              The Academy is a course list
            </h2>
            <p className="mt-3 max-w-sm text-muted-foreground">
              Short courses you can mark complete. A completion record is stored on this device. It does not unlock jobs and it is not a credential a company is required to trust.
            </p>
            <Link
              to="/academy"
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-md bg-foreground px-5 text-[0.875rem] font-semibold text-background"
            >
              Open the Academy
              <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />
            </Link>
          </div>
          <Carousel
            panels={[
              {
                title: 'Course: writing against a rubric',
                body: 'An example of how course progress looks. These percentages are not your score.',
                node: (
                  <div className="space-y-2.5">
                    {[
                      ['Writing against a rubric', 100],
                      ['Evaluation basics', 64],
                      ['Safety policy', 0],
                    ].map(([t, pct]) => (
                      <div key={t as string}>
                        <div className="flex justify-between text-[0.75rem]">
                          <span className="font-medium">{t}</span>
                          <span className="text-muted-foreground tabular-nums">{pct}%</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                          <span className="block h-full rounded-full bg-electric" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                ),
              },
              {
                title: 'Assessment preview',
                body: 'A sample of the kind of question a course can show. Completing it does not certify you.',
                node: (
                  <div className="rounded-md border border-border bg-secondary p-3">
                    <p className="text-[0.75rem] font-semibold">Rank these two answers on helpfulness</p>
                    <div className="mt-2 space-y-1.5">
                      {['Answer A · marked helpful', 'Answer B · marked unhelpful'].map((a, i) => (
                        <p key={a} className="flex items-center gap-2 rounded-sm bg-card px-2 py-1.5 text-[0.75rem]">
                          <span className={cn('grid size-4 place-items-center rounded-full', i === 0 ? 'bg-electric text-electric-foreground' : 'bg-secondary text-muted-foreground')}>
                            {i === 0 ? <Check className="size-2.5" strokeWidth={3} aria-hidden="true" /> : <X className="size-2.5" strokeWidth={3} aria-hidden="true" />}
                          </span>
                          {a}
                        </p>
                      ))}
                    </div>
                  </div>
                ),
              },
              {
                title: 'Practice project',
                body: 'One short batch, scored by a reviewer. Unpaid, and the first thing a company sees on your profile.',
                node: (
                  <div className="flex items-center justify-between gap-3 rounded-md bg-secondary p-3 text-[0.75rem]">
                    <span className="font-semibold">20 items · rubric attached</span>
                    <span className="rounded-full bg-card px-2.5 py-1 font-semibold">About an afternoon</span>
                  </div>
                ),
              },
            ]}
          />
        </div>
      </Section>

      {/* ── What a company is guaranteed. ────────────────────────────────── */}
      <Section ground="navy" labelledBy="guarantee-heading">
        <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
          <div>
            <Eyebrow onDark>Working with us</Eyebrow>
            <h2 id="guarantee-heading" className="mt-3 text-[clamp(1.75rem,3.2vw,2.6rem)]">
              What a company can expect, stated up front
            </h2>
            <h3 className="mt-6 font-display text-[0.9375rem] font-bold text-electric-light">Not promised</h3>
            <p className="mt-1 max-w-xs text-[0.875rem] text-primary-foreground/70">
              A fixed per-item price before the rubric is known, or work delivered without review.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {guarantees.map((g) => (
              <li key={g.title} className="rounded-lg border border-primary-foreground/15 p-4">
                <g.icon className="size-4 text-electric-light" strokeWidth={2} aria-hidden="true" />
                <p className="mt-2.5 text-[0.9375rem] font-extrabold">{g.title}</p>
                <p className="mt-1 text-[0.8125rem] leading-relaxed text-primary-foreground/70">{g.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* ── FAQ. ─────────────────────────────────────────────────────────── */}
      <Section ground="band" labelledBy="faq-heading">
        <div className="sr-only">
          <h2 id="faq-heading">Questions</h2>
        </div>
        <Faq />
      </Section>

      {/* ── Figures, labelled illustrative, and the testimonial position. ── */}
      <Section labelledBy="figures-heading">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
          <div>
            <Eyebrow>By the numbers</Eyebrow>
            <h2 id="figures-heading" className="mt-3 text-[clamp(1.75rem,3.2vw,2.6rem)]">
              What the product actually does
            </h2>
            <p className="mt-3 max-w-sm text-muted-foreground">
              Companies post roles. Trainers apply. Public career pages are fetched from employer boards, and only the titles those boards return are shown.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3">
            {[
              ['2', 'Account types'],
              ['1', 'Application record'],
              ['https', 'Apply links only'],
              ['0', 'Invented listings'],
              ['1', 'Acceptance ledger'],
              ['Live', 'Public career boards'],
            ].map(([v, k]) => (
              <div key={k} className="bg-card p-4">
                <p className="font-display text-[1.75rem] leading-none font-extrabold">{v}</p>
                <p className="mt-1.5 text-[0.75rem] leading-snug text-muted-foreground">{k}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-6">
          <EmptyState
            icon={BrainCircuit}
            title="Testimonials, when there are any"
            body="No trainer or company has used this platform yet, so there is no feedback to quote. Nothing is written here in their voice until someone real says it."
          />
          <div className="mt-6 flex items-center justify-between gap-4">
            <Brand />
            <Link
              to="/hire-trainers"
              className="inline-flex min-h-11 items-center gap-1.5 text-[0.875rem] font-semibold underline underline-offset-4"
            >
              Bring us a project
              <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </Section>

      {/* ── The closing gradient band. ───────────────────────────────────── */}
      <section aria-labelledby="closing-heading" className="relative overflow-hidden bg-primary text-primary-foreground">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(58% 95% at 12% 8%, color-mix(in oklch, var(--electric) 55%, transparent), transparent 66%), radial-gradient(56% 85% at 90% 92%, color-mix(in oklch, var(--violet) 50%, transparent), transparent 66%)',
          }}
        />
        <div className="relative mx-auto w-full max-w-content px-gutter py-section text-center">
          <h2 id="closing-heading" className="mx-auto max-w-2xl text-[clamp(1.9rem,4vw,3.1rem)]">
            Two doors. Trainer accounts and company accounts.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-[1.0625rem] text-primary-foreground/80">
            Bring a project to the team, or bring your skills to a project. Either way, a person checks the work before
            it counts.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/hire-trainers"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-electric px-6 text-[0.9375rem] font-semibold text-electric-foreground transition-transform hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              Hire AI Training Talent
              <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />
            </Link>
            <Link
              to="/become-trainer"
              className="inline-flex min-h-12 items-center justify-center rounded-md border border-primary-foreground/30 px-6 text-[0.9375rem] font-semibold transition-colors hover:bg-primary-foreground/10"
            >
              Become an AI Trainer
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}
