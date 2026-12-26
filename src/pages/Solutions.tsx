import { Link } from 'react-router'
import { ArrowRight, BadgeCheck, Banknote, FileText, FlaskConical, Gauge, Layers, ShieldCheck, Users, Workflow } from 'lucide-react'
import { WorkflowDiagram } from '@/components/WorkflowDiagram'
import { Section, TeamView, workTypes } from '@/components/Sections'

/* The eight work types, how a team is run, and what an API integration would
   look like. Each type states what the deliverable is, because that is what a
   buyer needs to compare. */

const extended = [
  { icon: FileText, title: 'Human data collection', body: 'Recorded speech, handwriting, gesture and sensor capture against a written script, with consent recorded per contributor.' },
  { icon: ShieldCheck, title: 'Red-teaming and safety', body: 'Native-speaker testers probe a model for harm in their own language and write the failure up as a reproducible case.' },
  { icon: Layers, title: 'A posted role', body: 'You write the description and the budget. Trainers apply, and you set the status on each application.' },
  { icon: Banknote, title: 'Localisation of a product', body: 'Interface strings, help text and canned replies, translated and reviewed by a native speaker in each language.' },
]

export default function Solutions() {
  return (
    <main>
      <section aria-labelledby="hero-heading" className="relative overflow-hidden border-b border-border">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(50% 70% at 82% 0%, color-mix(in oklch, var(--violet) 15%, transparent), transparent 70%), radial-gradient(45% 60% at 4% 20%, color-mix(in oklch, var(--electric) 12%, transparent), transparent 70%)',
          }}
        />
        <div className="relative mx-auto grid w-full max-w-content gap-8 px-gutter py-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:py-16">
          <div>
            <h1 className="max-w-xl text-[clamp(2.1rem,4.4vw,3.4rem)]">The human work an AI product needs, done to a written standard</h1>
            <p className="mt-4 max-w-lg text-[1.0625rem] leading-relaxed text-muted-foreground">
              The work types below are what a company can name on a role. AI WorkHub stores the post and the applications. It does not run a separate review team.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/hire-trainers"
                className="inline-flex min-h-12 items-center gap-2 rounded-md bg-electric px-5 text-[0.9375rem] font-semibold text-electric-foreground"
              >
                Talk through a project
                <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border">
            {[
              ['8', 'Work types'],
              ['6', 'Languages'],
              ['3', 'Review layers'],
              ['2', 'Engagement models'],
            ].map(([v, k]) => (
              <div key={k} className="bg-card p-4">
                <p className="font-display text-[1.75rem] leading-none font-extrabold">{v}</p>
                <p className="mt-1 text-[0.75rem] text-muted-foreground">{k}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Section labelledBy="types-heading">
        <h2 id="types-heading" className="max-w-md text-[clamp(1.75rem,3.2vw,2.6rem)]">
          Eight work types, and the thing you receive
        </h2>
        <div className="mt-7 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
          {workTypes.map((w) => (
            <div key={w.name} className="bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <w.icon className="size-5 text-electric" strokeWidth={2} aria-hidden="true" />
              </div>
              <h3 className="mt-3 text-[1rem] font-extrabold">{w.name}</h3>
              <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted-foreground">{w.body}</p>
              <p className="mt-3 border-t border-dashed border-border pt-2.5 text-[0.75rem] text-foreground">
                <span className="font-semibold">You receive:</span> {w.receive}
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section ground="band" labelledBy="beyond-heading">
        <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-14">
          <div>
            <h2 id="beyond-heading" className="text-[clamp(1.75rem,3.2vw,2.6rem)]">
              Beyond a single batch
            </h2>
            <p className="mt-3 max-w-sm text-muted-foreground">
              Programmes that keep running: a queue that refills, a rubric that improves, a team that learns your
              product.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {extended.map((e) => (
              <li key={e.title} className="rounded-lg border border-border bg-card p-5">
                <e.icon className="size-4 text-electric" strokeWidth={2} aria-hidden="true" />
                <p className="mt-2.5 text-[0.9375rem] font-extrabold">{e.title}</p>
                <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">{e.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section labelledBy="team-heading">
        <div className="grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-14">
          <div>
            <h2 id="team-heading" className="text-[clamp(1.75rem,3.2vw,2.6rem)]">
              Applications, not a managed team
            </h2>
            <p className="mt-3 max-w-md text-muted-foreground">
              The panel on the right is a layout sample. The names in it are not accounts and the percentages are not scores.
            </p>
            <ul className="mt-5 space-y-3">
              {[
                { icon: Users, t: 'Named applicants', b: 'Each application is tied to the account that sent it.' },
                { icon: Gauge, t: 'No control set', b: 'Nothing pauses a trainer. You accept or reject the application.' },
                { icon: FlaskConical, t: 'One role at a time', b: 'Post the description you want people to read. There is no test batch.' },
              ].map((r) => (
                <li key={r.t} className="flex gap-3">
                  <r.icon className="mt-0.5 size-4 shrink-0 text-electric" strokeWidth={2} aria-hidden="true" />
                  <div>
                    <p className="text-[0.9375rem] font-bold">{r.t}</p>
                    <p className="text-[0.8125rem] text-muted-foreground">{r.b}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <TeamView />
        </div>
      </Section>

      <Section ground="navy" labelledBy="api-heading">
        <div className="grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-14">
          <div>
            <h2 id="api-heading" className="text-[clamp(1.75rem,3.2vw,2.6rem)]">
              An integration is planned, not shipped
            </h2>
            <p className="mt-3 max-w-md text-[0.9375rem] text-primary-foreground/75">
              There is no API for pushing work items or pulling reviewed output. The box on the right is a sketch of a route that does not exist.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-md border border-primary-foreground/20 px-3 py-2 text-[0.75rem] font-semibold">
              <Workflow className="size-3.5 text-electric-light" strokeWidth={2} aria-hidden="true" />
              Status: planned for enterprise accounts
            </p>
          </div>
          <div className="overflow-hidden rounded-xl border border-primary-foreground/15 bg-primary-foreground/[0.06]">
            <div className="flex items-center justify-between border-b border-primary-foreground/15 px-4 py-2.5">
              <span className="text-[0.6875rem] font-bold tracking-[0.1em] uppercase">Proposed endpoint</span>
              <span className="rounded-full bg-primary-foreground/10 px-2 py-0.5 text-[0.625rem] font-semibold">Not live</span>
            </div>
            <pre className="overflow-x-auto p-4 text-[0.75rem] leading-relaxed">
              <code>{`POST /v1/batches
{
  "work_type": "evaluation.pairwise",
  "language": "hi-IN",
  "rubric_id": "rub_helpfulness_03",
  "items": 400,
  "due": "2026-04-17"
}

→ 202 { "batch_id": "b_…", "state": "rubric_review" }`}</code>
            </pre>
            <div className="flex items-center gap-2 border-t border-primary-foreground/15 px-4 py-2.5 text-[0.75rem] text-primary-foreground/70">
              <BadgeCheck className="size-3.5 text-electric-light" strokeWidth={2} aria-hidden="true" />
              This route is not implemented
            </div>
          </div>
        </div>
      </Section>

      <Section labelledBy="close-heading">
        <div className="rounded-xl border border-border bg-secondary p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="close-heading" className="text-[clamp(1.4rem,2.6vw,2rem)]">
                Start with one work type and one language
              </h2>
              <p className="mt-2 max-w-lg text-[0.875rem] text-muted-foreground">
                Post one role, in one language, and read the applications that arrive.
              </p>
            </div>
            <Link
              to="/hire-trainers"
              className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-md bg-foreground px-5 text-[0.9375rem] font-semibold text-background"
            >
              Post a role
              <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-6 border-t border-border pt-4">
            <WorkflowDiagram />
          </div>
        </div>
      </Section>
    </main>
  )
}
