import { Link } from 'react-router'
import { BadgeCheck, Check, Clock, GraduationCap, Languages, ShieldCheck, UserCheck } from 'lucide-react'
import { Faq } from '@/components/Faq'
import { Section } from '@/components/Sections'
import { ShortForm, type Field } from '@/components/FormKit'

/* The worker's front door: what you get, the verification path, and a
   registration form that validates and stores the submission securely in Cloud Firestore. */

const benefits = [
  { icon: Clock, title: 'You choose the role', body: 'Open the listing, read the budget the company wrote, and apply only if it fits.' },
  { icon: Languages, title: 'Your languages on the application', body: 'Hindi, Tamil, Telugu, Marathi, Bengali, English, or another language you enter.' },
  { icon: BadgeCheck, title: 'One application record', body: 'The company sees the account that applied. There is no separate score.' },
  { icon: ShieldCheck, title: 'A desk you can reopen', body: 'Applications stay on your account. Accepted work is listed there.' },
]

const path = [
  { title: 'Create an account', body: 'Name, email, and the language you work in.', time: 'A few minutes' },
  { title: 'Add a profile', body: 'The note and resume you want a company to read.', time: 'When you are ready' },
  { title: 'Apply', body: 'Each application is stored with that account.', time: 'Per role' },
  { title: 'Wait for the company', body: 'They shortlist, ask for a meeting link, or accept.', time: 'Their review' },
]

const fields: Field[] = [
  { id: 'name', label: 'Full name', required: true, placeholder: 'As printed on your ID' },
  { id: 'email', label: 'Email', type: 'email', required: true, placeholder: 'you@example.com', half: true },
  { id: 'phone', label: 'Phone', type: 'tel', optional: true, placeholder: '+91', half: true },
  { id: 'language', label: 'Main language', required: true, half: true, options: ['Hindi', 'Tamil', 'Telugu', 'Marathi', 'Bengali', 'English'] },
  { id: 'work', label: 'Work type', required: true, options: ['Annotation', 'Evaluation', 'Transcription', 'Multilingual', 'Prompting'] },
  { id: 'note', label: 'Anything we should know', placeholder: 'Existing experience, availability, a degree in a relevant subject', optional: true },
]

export default function BecomeTrainer() {
  return (
    <main>
      <section aria-labelledby="hero-heading" className="relative overflow-hidden border-b border-border">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(45% 60% at 88% 12%, color-mix(in oklch, var(--violet) 14%, transparent), transparent 70%), radial-gradient(50% 50% at 6% 0%, color-mix(in oklch, var(--electric) 12%, transparent), transparent 70%)',
          }}
        />
        <div className="relative mx-auto grid w-full max-w-content gap-8 px-gutter py-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-16">
          <div>
            <h1 className="text-[clamp(2.1rem,4.4vw,3.4rem)]">Get paid to teach a model what you already know</h1>
            <p className="mt-4 max-w-lg text-[1.0625rem] leading-relaxed text-muted-foreground">
              Create an account, apply to roles companies post here, or open a career-page listing on the employer’s site.
            </p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {['Real account', 'Roles companies post', 'Career-page links', 'Your application record'].map((t) => (
                <li key={t} className="rounded-full border border-border bg-card px-3 py-1.5 text-[0.75rem] font-semibold">
                  {t}
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <Link
                to="/signup/trainer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-electric px-5 text-[0.9375rem] font-bold text-electric-foreground shadow-sm hover:bg-electric/90 transition-all"
              >
                Create a trainer account
              </Link>
              <Link
                to="/login/trainer"
                className="inline-flex min-h-12 items-center justify-center rounded-md border border-input bg-card px-5 text-[0.9375rem] font-semibold hover:bg-secondary transition-colors"
              >
                Sign In to Trainer Portal
              </Link>
              <Link
                to="/find-jobs"
                className="inline-flex min-h-12 items-center justify-center rounded-md border border-border bg-background px-4 text-[0.9375rem] font-semibold hover:bg-secondary transition-colors"
              >
                Browse open roles
              </Link>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-5 shadow-raised">
            <p className="flex items-center gap-2 text-[0.875rem] font-bold">
              <UserCheck className="size-4 text-electric" strokeWidth={2} aria-hidden="true" />
              Applying for Hindi evaluation
            </p>
            <p className="mt-1 text-[0.75rem] text-muted-foreground">Example of a finished profile</p>
            <div className="mt-4 space-y-2">
              {[
                ['Identity', 'Verified'],
                ['Skills test', '88 / 100'],
                ['Language check', 'Passed'],
                ['Practice project', 'Reviewed'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between border-b border-dashed border-border pb-2 text-[0.8125rem] last:border-0 last:pb-0">
                  <span className="text-muted-foreground">{k}</span>
                  <span className="flex items-center gap-1 font-semibold">
                    <Check className="size-3.5 text-electric" strokeWidth={3} aria-hidden="true" />
                    {v}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-4 rounded-md bg-secondary px-3 py-2 text-[0.75rem] text-secondary-foreground">
              Ready for batches in this work type
            </p>
          </div>
        </div>
      </section>

      <Section labelledBy="frame-heading">
        <h2 id="frame-heading" className="max-w-md text-[clamp(1.6rem,3vw,2.3rem)]">
          What being a trainer actually involves
        </h2>
        <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((b) => (
            <div key={b.title} className="rounded-lg border border-border p-5">
              <b.icon className="size-5 text-electric" strokeWidth={2} aria-hidden="true" />
              <h3 className="mt-3 text-[0.9375rem] font-extrabold">{b.title}</h3>
              <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted-foreground">{b.body}</p>
            </div>
          ))}
        </div>
        <p className="mt-5 max-w-2xl text-[0.8125rem] leading-relaxed text-muted-foreground">
          No pay is guaranteed and no amount of work is promised. A batch is offered when a project matches your tested
          skills; what you earn follows the items you deliver and get approved.
        </p>
      </Section>

      <Section ground="band" labelledBy="path-heading">
        <div className="grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-14">
          <div>
            <h2 id="path-heading" className="text-[clamp(1.6rem,3vw,2.3rem)]">
              The verification path
            </h2>
            <p className="mt-3 max-w-sm text-muted-foreground">
              Here the order carries meaning, so the steps are numbered. Most people finish the first three in two days.
            </p>
            <Link
              to="/academy"
              className="mt-5 inline-flex min-h-11 items-center gap-2 text-[0.875rem] font-semibold underline underline-offset-4"
            >
              <GraduationCap className="size-4" strokeWidth={2} aria-hidden="true" />
              Prepare in the Academy first
            </Link>
          </div>
          <ol className="space-y-0">
            {path.map((p, i) => (
              <li key={p.title} className="flex gap-4 border-b border-border py-4 first:pt-0 last:border-0">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-foreground text-[0.75rem] font-extrabold text-background tabular-nums">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-[1rem] font-extrabold">{p.title}</p>
                    <span className="text-[0.6875rem] font-semibold tracking-[0.08em] text-muted-foreground uppercase">{p.time}</span>
                  </div>
                  <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">{p.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      <Section labelledBy="register-heading" ground="band">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
          <div>
            <h2 id="register-heading" className="text-[clamp(1.6rem,3vw,2.3rem)]">
              Register as a trainer
            </h2>
            <p className="mt-3 max-w-sm text-muted-foreground">
              Name, email, and the language you want on applications. This form stores an inquiry. The account itself is created on the sign-up page.
            </p>
            <p className="mt-4 rounded-lg border border-border bg-card p-4 text-[0.8125rem] leading-relaxed text-muted-foreground">
              This sends your details to the inquiry list. It does not create the login. Use Create a trainer account for that.
            </p>
          </div>
          <ShortForm
            formId="trainer"
            fields={fields}
            submitLabel="Create my profile"
            doneTitle="Your registration has been submitted"
            doneSteps={[
              'Your account is created. You can apply to open roles with that profile.',
              'Sign up with the same email if you want to apply.',
              'Applications you send are visible to the company that posted the role.',
            ]}
            note="No identity document is collected on this form."
          />
        </div>
      </Section>

      <Section labelledBy="register-heading" ground="band">
        <div className="sr-only">
          <h2 id="faq-heading">Questions</h2>
        </div>
        <Faq
          heading="Before you register"
          items={[
            { q: 'Do I need a degree?', a: 'No. A company reads the profile you submit. This site does not run a skills test.' },
            { q: 'How much can I earn?', a: 'Only what the role lists. Career-page roles show pay when the employer published it. Otherwise the field says it is not listed.' },
            { q: 'Can I work from a phone?', a: 'You can browse and apply from a phone. The work itself happens with the company or on the employer’s site.' },
            { q: 'What happens to my ID?', a: 'This form does not collect one. The trust page lists what is stored.' },
          ]}
        />
      </Section>
    </main>
  )
}
