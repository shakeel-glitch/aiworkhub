import { Link } from 'react-router'
import { ArrowRight, BadgeCheck, Clock, FileText, Languages, ShieldCheck, Users } from 'lucide-react'
import { Section } from '@/components/Sections'
import { ShortForm, type Field } from '@/components/FormKit'

/* The company's front door. Direct hiring and managed delivery are set side by
   side rather than folded into one offer, because they are chosen differently:
   one buys a shortlist, the other buys the finished batch. */

const direct = [
  'You write the role and the budget.',
  'Trainers apply with their accounts.',
  'You read those applications on your desk.',
  'You set the status.',
]

const managed = [
  'You post the role and the budget.',
  'Trainers apply with their accounts.',
  'You shortlist, add a meeting link, or accept.',
  'The application record stays on your desk.',
]

const fields: Field[] = [
  { id: 'name', label: 'Your name', required: true, placeholder: 'Who we are replying to' },
  { id: 'company', label: 'Company', required: true, placeholder: 'Registered name', half: true },
  { id: 'email', label: 'Work email', type: 'email', required: true, placeholder: 'you@company.com', half: true },
  { id: 'work', label: 'Work type', required: true, options: ['Annotation', 'Evaluation', 'Transcription', 'Multilingual', 'Prompting', 'Collection', 'Red-teaming'] },
  { id: 'language', label: 'Language', required: true, half: true, options: ['English', 'Hindi', 'Tamil', 'Telugu', 'Marathi', 'Bengali', 'Several'] },
  { id: 'volume', label: 'Volume to start', optional: true, half: true, placeholder: 'e.g. 2,000 items' },
  { id: 'brief', label: 'What the batch is for', rows: 3, required: true, placeholder: 'The model, the decision it supports, and what a good answer looks like.' },
]

export default function HireTrainers() {
  return (
    <main>
      <section aria-labelledby="hero-heading" className="relative overflow-hidden border-b border-border">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(48% 70% at 90% 4%, color-mix(in oklch, var(--electric) 14%, transparent), transparent 70%), radial-gradient(45% 60% at 0% 30%, color-mix(in oklch, var(--violet) 12%, transparent), transparent 70%)',
          }}
        />
        <div className="relative mx-auto grid w-full max-w-content gap-10 px-gutter py-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-16">
          <div>
            <h1 className="text-[clamp(2.1rem,4.4vw,3.4rem)]">Post a role. Read the applications.</h1>
            <p className="mt-4 max-w-lg text-[1.0625rem] leading-relaxed text-muted-foreground">
              A company account can publish a role. Trainers apply with the account they signed in with. You review those applications on your desk.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/login/recruiter"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-electric px-5 text-[0.9375rem] font-bold text-electric-foreground shadow-md transition-all hover:bg-electric/90"
              >
                Open Recruiter Hiring Desk
                <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />
              </Link>
              <Link
                to="/signup/recruiter"
                className="inline-flex min-h-12 items-center justify-center rounded-md border border-input bg-card px-5 text-[0.9375rem] font-semibold hover:bg-background transition-colors"
              >
                Register as Employer
              </Link>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-5 shadow-raised">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[0.9375rem] font-extrabold">Posting preview</p>
              <span className="rounded-full border border-border px-2 py-0.5 text-[0.625rem] font-bold tracking-[0.08em] text-muted-foreground uppercase">
                Example
              </span>
            </div>
            <dl className="mt-3 space-y-2.5 text-[0.8125rem]">
              {[
                ['Role', 'The title you write'],
                ['Budget', 'The amount you list'],
                ['Applicants', 'Accounts that apply'],
                ['Review', 'On your desk'],
                ['Record', 'Status you set'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-3 border-b border-dashed border-border pb-2 last:border-0 last:pb-0">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-right font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-3 flex items-center gap-2 rounded-md bg-secondary px-3 py-2 text-[0.75rem] font-semibold">
              <Users className="size-3.5 text-electric" strokeWidth={2} aria-hidden="true" />
              An example of a posted role. These lines are not a live listing.
            </div>
          </div>
        </div>
      </section>

      <Section labelledBy="models-heading">
        <h2 id="models-heading" className="max-w-lg text-[clamp(1.75rem,3.2vw,2.6rem)]">
          One desk for the roles you post
        </h2>
        <div className="mt-7 grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[1.125rem] font-extrabold">Hire trainers directly</h3>
              <span className="rounded-full bg-secondary px-2.5 py-1 text-[0.625rem] font-bold tracking-[0.08em] uppercase">You lead</span>
            </div>
            <p className="mt-2 text-[0.875rem] leading-relaxed text-muted-foreground">
              Post a role from a company account. The people who apply are the accounts that signed in.
            </p>
            <ul className="mt-4 space-y-2">
              {direct.map((d) => (
                <li key={d} className="flex gap-2 text-[0.8125rem]">
                  <BadgeCheck className="mt-0.5 size-3.5 shrink-0 text-electric" strokeWidth={2} aria-hidden="true" />
                  {d}
                </li>
              ))}
            </ul>
            <Link to="/signup?role=company" className="mt-5 inline-flex min-h-11 items-center gap-1.5 text-[0.875rem] font-semibold underline underline-offset-4">
              Create a company account
              <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
          <div className="relative overflow-hidden rounded-xl border border-primary-foreground/15 bg-primary p-5 text-primary-foreground sm:p-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(60% 90% at 100% 0%, color-mix(in oklch, var(--electric) 40%, transparent), transparent 65%)',
              }}
            />
            <div className="relative">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[1.125rem] font-extrabold">What the desk records</h3>
                <span className="rounded-full bg-electric px-2.5 py-1 text-[0.625rem] font-bold tracking-[0.08em] text-electric-foreground uppercase">You decide</span>
              </div>
              <p className="mt-2 text-[0.875rem] leading-relaxed text-primary-foreground/75">
                There is no delivery lead. You shortlist, add a meeting link, or accept. The status stays on the application.
              </p>
              <ul className="mt-4 space-y-2">
                {managed.map((d) => (
                  <li key={d} className="flex gap-2 text-[0.8125rem]">
                    <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-electric-light" strokeWidth={2} aria-hidden="true" />
                    {d}
                  </li>
                ))}
              </ul>
              <Link to="/signup?role=company" className="mt-5 inline-flex min-h-11 items-center gap-1.5 text-[0.875rem] font-semibold underline underline-offset-4">
                Post a role
                <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </Section>

      <Section ground="band" labelledBy="steps-heading">
        <div className="grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-14">
          <div>
            <h2 id="steps-heading" className="text-[clamp(1.6rem,3vw,2.3rem)]">
              From a posted role to a decision
            </h2>
            <p className="mt-3 max-w-sm text-muted-foreground">
              What happens after you post a role.
            </p>
          </div>
          <ol className="space-y-0">
            {[
              { icon: FileText, t: 'Post the role', b: 'Title, budget, language, and the description you want applicants to read.' },
              { icon: Users, t: 'Applications arrive', b: 'Each one is tied to the trainer account that sent it.' },
              { icon: Languages, t: 'You decide', b: 'Shortlist, ask for a real meeting link, accept, or reject.' },
              { icon: ShieldCheck, t: 'The record remains', b: 'The status stays on the application. Nothing is scored behind it.' },
            ].map((s, i) => (
              <li key={s.t} className="flex gap-4 border-b border-border py-4 first:pt-0 last:border-0">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-foreground text-[0.75rem] font-extrabold text-background tabular-nums">
                  {i + 1}
                </span>
                <div>
                  <p className="flex items-center gap-2 text-[1rem] font-extrabold">
                    <s.icon className="size-4 text-electric" strokeWidth={2} aria-hidden="true" />
                    {s.t}
                  </p>
                  <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">{s.b}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      <Section labelledBy="guarantee-heading" ground="navy">
        <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
          <div>
            <h2 id="guarantee-heading" className="text-[clamp(1.75rem,3.2vw,2.6rem)]">
              What the hiring desk does
            </h2>
            <h3 className="mt-6 text-[0.9375rem] font-bold text-electric-light">What we do not commit to</h3>
            <p className="mt-1 max-w-xs text-[0.875rem] text-primary-foreground/70">
              It does not test identity, assign a reviewer, or calculate an agreement score.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {[
              { icon: ShieldCheck, t: 'Your applicants only', b: 'The desk shows applications to roles this company account posted.' },
              { icon: Clock, t: 'Status you set', b: 'Submitted, shortlisted, interview, accepted, or rejected.' },
              { icon: FileText, t: 'The role text, kept', b: 'Applicants see the description and budget you saved.' },
              { icon: BadgeCheck, t: 'Real accounts only', b: 'Each application is tied to the trainer who signed in.' },
            ].map((g) => (
              <li key={g.t} className="rounded-lg border border-primary-foreground/15 p-4">
                <g.icon className="size-4 text-electric-light" strokeWidth={2} aria-hidden="true" />
                <p className="mt-2.5 text-[0.9375rem] font-extrabold">{g.t}</p>
                <p className="mt-1 text-[0.8125rem] leading-relaxed text-primary-foreground/70">{g.b}</p>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section labelledBy="contact-heading">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
          <div id="contact" className="scroll-mt-24">
            <h2 id="contact-heading" className="text-[clamp(1.6rem,3vw,2.3rem)]">
              Send a note before you post
            </h2>
            <p className="mt-3 max-w-sm text-muted-foreground">
              This stores a message. It does not create a role. Create a company account to post one trainers can apply to.
            </p>
            <p className="mt-4 rounded-lg border border-border bg-card p-4 text-[0.8125rem] leading-relaxed text-muted-foreground">
              This form stores a message. Posting a role that trainers can apply to is done after you create a company account.
            </p>
          </div>
          <ShortForm
            formId="company"
            fields={fields}
            submitLabel="Send the brief"
            doneTitle="Your project brief has been received"
            doneSteps={[
              'The message is saved as an inquiry.',
              'Create a company account to post a role trainers can apply to.',
              'Applications show on that account’s desk.',
            ]}
            note="The form does not hire anyone by itself."
          />
        </div>
      </Section>
    </main>
  )
}
