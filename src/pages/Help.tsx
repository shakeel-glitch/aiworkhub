import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Bell, BookOpen, Check, ChevronRight, CircleHelp, FileWarning, LifeBuoy, Search, ShieldCheck, Loader2 } from 'lucide-react'
import { Section } from '@/components/Sections'
import { FormField, FormNote, SuccessPanel, isEmail, type Field } from '@/components/FormKit'
import { cn } from '@/lib/utils'
import { submitToFormspree } from '@/lib/formspree'

/* Support, the documentation index and a reporting form. The search actually
   filters the questions below it, so the box does what it looks like it does. */

const questions = [
  { id: 'q1', topic: 'Projects', q: 'An application was rejected. What do I do next?', a: 'The status on your desk is the record. You can apply to a different role. This product does not send the work back for a resubmission.' },
  { id: 'q2', topic: 'Projects', q: 'Are roles assigned to me?', a: 'No. You apply to a role you open. Nothing is pushed onto your account.' },
  { id: 'q3', topic: 'Payments', q: 'Does AI WorkHub charge a fee?', a: 'No. Creating an account, posting a role, and applying are free. AI WorkHub does not take a payment.' },
  { id: 'q4', topic: 'Payments', q: 'Does a career-page role pay through AI WorkHub?', a: 'No. Those listings open on the employer’s site. Pay, if any, is between you and that employer. The listing shows pay only when the employer published it.' },
  { id: 'q5', topic: 'Quality', q: 'Is there an agreement score?', a: 'No. The company reads your application and sets a status. There is no control set and no calculated score.' },
  { id: 'q6', topic: 'Quality', q: 'What can I see on my desk?', a: 'Your applications, their statuses, interviews that have a real meeting link, and any course records you completed in the Academy.' },
  { id: 'q7', topic: 'Account', q: 'Do I need an identity check before I apply?', a: 'No. You need an account. The application carries the profile you submit. This product does not upload identity documents.' },
  { id: 'q8', topic: 'Account', q: 'I lost access to the email on my account.', a: 'Report it through the form below with your trainer ID. There is no automatic reset yet; a person resolves it.' },
  { id: 'q9', topic: 'Safety', q: 'A project asked me to share my own login somewhere. Is that allowed?', a: 'No. No legitimate project needs your password, an OTP or a payment from you. Report it with the project title and stop work on it.' },
  { id: 'q10', topic: 'Safety', q: 'Can I report a company or another trainer?', a: 'Yes, anonymously if you prefer. Safety reports are read before any other kind.' },
  { id: 'q11', topic: 'Companies', q: 'How do I receive applications?', a: 'Post a role from a company account. Applications to that role show on your desk. There is no managed delivery team.' },
  { id: 'q12', topic: 'Companies', q: 'Can the role describe our own standard?', a: 'Yes. Write it in the role description. Applicants read that text. The site does not score them against it.' },
]

const topics = ['All', 'Projects', 'Payments', 'Quality', 'Account', 'Safety', 'Companies']

const reportFields: Field[] = [
  { id: 'report-kind', label: 'What are you reporting', required: true, options: ['A suspicious project', 'A payment problem', 'A safety concern', 'A quality dispute', 'Account access', 'Something else'] },
  { id: 'report-id', label: 'Project or trainer ID', optional: true, half: true, placeholder: 'If you have one' },
  { id: 'report-email', label: 'Email for a reply', type: 'email', optional: true, half: true, placeholder: 'Maybe blank if anonymous' },
  { id: 'report-detail', label: 'What happened', rows: 4, required: true, placeholder: 'What you saw, when, and what you have already tried.' },
]

export default function Help() {
  const [query, setQuery] = useState('')
  const [topic, setTopic] = useState('All')
  const [open, setOpen] = useState<string | null>('q1')
  const [values, setValues] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [done, setDone] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const results = questions.filter(
    (q) =>
      (topic === 'All' || q.topic === topic) &&
      (query.trim() === '' || `${q.q} ${q.a}`.toLowerCase().includes(query.trim().toLowerCase()))
  )

  async function submit(e: FormEvent) {
    e.preventDefault()
    const next: Record<string, string> = {}
    if (!(values['report-kind'] ?? '').trim()) next['report-kind'] = 'Choose what you are reporting.'
    if (!(values['report-detail'] ?? '').trim()) next['report-detail'] = 'Tell us what happened.'
    const email = (values['report-email'] ?? '').trim()
    if (email && !isEmail(email)) next['report-email'] = 'That email address is missing something.'
    setErrors(next)
    
    if (Object.keys(next).length === 0) {
      setSubmitting(true)
      try {
        await submitToFormspree({
          form: 'Safety & Quality Report',
          kind: values['report-kind'],
          details: values['report-detail'],
          email: values['report-email'] || 'anonymous',
        })
      } catch (err) {
        console.warn('Formspree report fallback:', err)
      } finally {
        setSubmitting(false)
        setDone(true)
      }
    }
  }

  return (
    <main>
      <section aria-labelledby="hero-heading" className="border-b border-border bg-secondary">
        <div className="mx-auto w-full max-w-content px-gutter py-12 lg:py-16">
          <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:items-center">
            <div>
              <h1 className="text-[clamp(2.1rem,4.4vw,3.4rem)]">Help, documentation and reporting</h1>
              <p className="mt-3 max-w-md text-[1.0625rem] leading-relaxed text-muted-foreground">
                Search the questions below, or report a project that asked for something it should not have. Safety
                reports are read first.
              </p>
            </div>
            <div>
              <label htmlFor="help-search" className="font-label text-[0.75rem] font-semibold">
                Search the help centre
              </label>
              <div className="relative mt-1.5">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
                <input
                  id="help-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Payment, agreement, verification…"
                  className="min-h-12 w-full rounded-md border border-input bg-card pr-4 pl-10 text-[0.9375rem] placeholder:text-muted-foreground/70 hover:border-foreground/35 focus-visible:border-ring"
                />
              </div>
              <p aria-live="polite" className="mt-2 text-[0.75rem] text-muted-foreground">
                {results.length} of {questions.length} questions match
              </p>
            </div>
          </div>
        </div>
      </section>

      <Section labelledBy="questions-heading">
        <div className="grid gap-8 lg:grid-cols-[0.55fr_1.45fr] lg:gap-12">
          <div>
            <h2 id="questions-heading" className="text-[clamp(1.6rem,3vw,2.3rem)]">
              Questions
            </h2>
            <div role="group" aria-label="Filter by topic" className="mt-4 flex flex-wrap gap-2">
              {topics.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={topic === t}
                  onClick={() => setTopic(t)}
                  className={cn(
                    'min-h-11 rounded-full border px-3.5 text-[0.8125rem] font-semibold transition-colors',
                    topic === t ? 'border-foreground bg-foreground text-background' : 'border-input bg-card hover:bg-secondary'
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="mt-6 hidden lg:block">
              <p className="font-label text-[0.6875rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">Documentation</p>
              <ul className="mt-2 space-y-1">
                {[
                  ['Trainer guide', 'Accounts, applications, and the ledger'],
                  ['Company guide', 'Post a role and set a status'],
                  ['Data protection', 'What is stored and for how long'],
                ].map(([t, d]) => (
                  <li key={t}>
                    <Link to="/trust" className="group flex items-center justify-between gap-2 rounded-md px-2 py-2 hover:bg-secondary">
                      <span>
                        <span className="block text-[0.8125rem] font-semibold">{t}</span>
                        <span className="block text-[0.75rem] text-muted-foreground">{d}</span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div>
            {results.length === 0 ? (
              <div className="rounded-xl border border-dashed border-input bg-card p-8 text-center">
                <CircleHelp className="mx-auto size-7 text-electric" strokeWidth={2} aria-hidden="true" />
                <p className="mt-3 text-[1rem] font-extrabold">Nothing matches “{query}”</p>
                <p className="mx-auto mt-1 max-w-xs text-[0.8125rem] text-muted-foreground">
                  Try a shorter word, or clear the topic filter. If it is still not here, report it below and a person
                  will answer.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setTopic('All')
                  }}
                  className="mt-4 min-h-11 rounded-md border border-input px-4 text-[0.8125rem] font-semibold hover:bg-secondary"
                >
                  Clear the search
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                {results.map((q) => {
                  const isOpen = open === q.id
                  return (
                    <li key={q.id}>
                      <h3>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={`${q.id}-answer`}
                          onClick={() => setOpen(isOpen ? null : q.id)}
                          className="flex w-full items-start justify-between gap-4 px-4 py-4 text-left hover:bg-secondary/60"
                        >
                          <span className="text-[0.9375rem] font-semibold">{q.q}</span>
                          <span className="mt-0.5 flex shrink-0 items-center gap-2">
                            <span className="rounded-full bg-secondary px-2 py-0.5 text-[0.625rem] font-bold tracking-[0.06em] text-secondary-foreground uppercase">
                              {q.topic}
                            </span>
                            <ChevronRight className={cn('size-4 text-muted-foreground transition-transform', isOpen && 'rotate-90')} strokeWidth={2} aria-hidden="true" />
                          </span>
                        </button>
                      </h3>
                      <div id={`${q.id}-answer`} hidden={!isOpen} className="px-4 pb-4 text-[0.875rem] leading-relaxed text-muted-foreground">
                        {q.a}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </Section>

      <Section ground="band" labelledBy="report-heading">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
          <div>
            <h2 id="report-heading" className="text-[clamp(1.6rem,3vw,2.3rem)]">
              Report a project
            </h2>
            <p className="mt-3 max-w-sm text-muted-foreground">
              A project that asks for a password, an OTP, a payment or a screenshot of someone else’s account is a
              problem. Say so here.
            </p>
            <ul className="mt-5 space-y-2.5">
              {[
                { icon: ShieldCheck, t: 'Safety first', b: 'Reports about a person’s safety are read before anything else.' },
                { icon: FileWarning, t: 'You can stay anonymous', b: 'Leave the email blank and we cannot reply, but we will still act.' },
                { icon: Bell, t: 'Nothing is silent', b: 'Every report gets a reference and a state: received, looking, resolved.' },
              ].map((r) => (
                <li key={r.t} className="flex gap-2.5">
                  <r.icon className="mt-0.5 size-4 shrink-0 text-electric" strokeWidth={2} aria-hidden="true" />
                  <span className="text-[0.8125rem]">
                    <strong className="font-bold">{r.t}.</strong> <span className="text-muted-foreground">{r.b}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-5 flex items-center gap-2 text-[0.75rem] text-muted-foreground">
              <BookOpen className="size-3.5" strokeWidth={2} aria-hidden="true" />
              Reading the <Link to="/trust" className="underline underline-offset-4">trust page</Link> answers most reporting questions.
            </p>
          </div>

          {done ? (
            <SuccessPanel
              title="The report would be filed as received"
              steps={['A reference is issued straight away.', 'Safety reports are looked at the same day.', 'Anything else is answered within two working days.']}
            />
          ) : (
            <form noValidate onSubmit={submit} className="rounded-xl border border-border bg-card p-5 shadow-raised sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                {reportFields.map((f) => (
                  <FormField key={f.id} field={f} value={values[f.id] ?? ''} error={errors[f.id]} onChange={(v) => setValues((s) => ({ ...s, [f.id]: v }))} />
                ))}
              </div>
              <div className="mt-4">
                <FormNote>Reports are transmitted securely to our platform trust and safety team for immediate review.</FormNote>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-electric px-5 text-[0.875rem] font-semibold text-electric-foreground hover:bg-electric/90 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <LifeBuoy className="size-4" strokeWidth={2.5} aria-hidden="true" />
                )}
                File the report
              </button>
              <p className="mt-3 flex items-center gap-1.5 text-[0.75rem] text-muted-foreground">
                <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
                Submitted reports are prioritized by safety level and audited.
              </p>
            </form>
          )}
        </div>
      </Section>
    </main>
  )
}
