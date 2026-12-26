import { Link } from 'react-router'
import { ArrowRight, Eye, FileCheck2, Fingerprint, LockKeyhole, ScrollText, ShieldCheck } from 'lucide-react'

/* The policy page. It is a document, so it is set as one: a narrow column, a
   contents list that links in, and prose rather than cards. */

const sections = [
  { id: 'verification', title: 'How an account works' },
  { id: 'quality', title: 'How a decision is recorded' },
  { id: 'privacy', title: 'What is stored about you' },
  { id: 'companies', title: 'What companies see' },
  { id: 'data-protection', title: 'The data-protection position' },
  { id: 'limits', title: 'What this preview does not do' },
]

export default function Trust() {
  return (
    <main>
      <section className="border-b border-border">
        <div className="mx-auto w-full max-w-content px-gutter py-section">
          <p className="flex items-center gap-2 font-label text-[0.6875rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            <ShieldCheck className="size-3.5" strokeWidth={2.25} aria-hidden="true" />
            Trust and data
          </p>
          <h1 className="mt-3 max-w-3xl text-[length:var(--hero-mobile)] leading-[var(--heading-line)] md:text-[clamp(2.3rem,4vw,3.5rem)]">
            Accounts are real. Applications stay with the person who sent them. Payments are confirmed by the card processor.
          </h1>
          <p className="mt-4 max-w-xl text-[1.0625rem] text-muted-foreground">
            What is stored, who can see an application, and what this product does not check.
          </p>
        </div>
      </section>

      <div className="mx-auto grid w-full max-w-content gap-10 px-gutter py-section lg:grid-cols-[15rem_1fr] lg:gap-16">
        <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
          <p className="font-label text-[0.6875rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            On this page
          </p>
          <ol className="mt-3 space-y-1 border-l border-border">
            {sections.map((s, i) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="flex min-h-9 items-center gap-2 border-l-2 border-transparent pl-3 text-[0.8125rem] text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                >
                  <span className="font-label text-[0.625rem] tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="max-w-[68ch] space-y-10">
          <article id="verification" className="scroll-mt-24">
            <h2 className="flex items-center gap-2.5 text-[1.375rem]">
              <Fingerprint className="size-5 text-electric" strokeWidth={1.75} aria-hidden="true" />
              How an account works
            </h2>
            <div className="mt-3 space-y-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
              <p>
                A trainer signs in with Firebase Authentication and applies with the name, languages, note, and resume they enter. There is no government-ID check and no skills test that gates a role.
              </p>
              <p>
                An admin can mark an account verified in the admin table. That flag is a label they set. It is not the result of a document check.
              </p>
            </div>
          </article>

          <article id="quality" className="scroll-mt-24">
            <h2 className="flex items-center gap-2.5 text-[1.375rem]">
              <FileCheck2 className="size-5 text-electric" strokeWidth={1.75} aria-hidden="true" />
              How a decision is recorded
            </h2>
            <div className="mt-3 space-y-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
              <p>
                The company reads the application and sets a status: submitted, shortlisted, interview, accepted, or rejected. The product does not compare labels, hold back a control set, or calculate agreement.
              </p>
              <p>
                If the profile has no agreement score, the desk shows a dash. A number appears only if one was stored on that account. New accounts start at zero and display a dash.
              </p>
            </div>
          </article>

          <article id="privacy" className="scroll-mt-24">
            <h2 className="flex items-center gap-2.5 text-[1.375rem]">
              <LockKeyhole className="size-5 text-electric" strokeWidth={1.75} aria-hidden="true" />
              What is stored about you
            </h2>
            <div className="mt-3 space-y-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
              <p>
                As a trainer: your name, email, languages, the note you write, and the applications you send. As a company: the roles you post and the applications those roles receive.
              </p>
              <p>
                This product does not collect identity documents. A company sees the name, email, and profile the trainer submitted with the application.
              </p>
            </div>
          </article>

          <article id="companies" className="scroll-mt-24">
            <h2 className="flex items-center gap-2.5 text-[1.375rem]">
              <Eye className="size-5 text-electric" strokeWidth={1.75} aria-hidden="true" />
              What companies see
            </h2>
            <ul className="mt-3 space-y-2 text-[0.9375rem] leading-relaxed text-muted-foreground">
              {[
                'The name, email, languages, and note on the application. No identity document.',
                'The status the company sets. No agreement figure and no return rate.',
                'The application is tied to the account that sent it.',
              ].map((l) => (
                <li key={l} className="flex gap-2.5">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-electric" aria-hidden="true" />
                  {l}
                </li>
              ))}
            </ul>
          </article>

          <article id="data-protection" className="scroll-mt-24 rounded-xl bg-primary p-5 text-primary-foreground sm:p-7">
            <h2 className="flex items-center gap-2.5 text-[1.375rem]">
              <ScrollText className="size-5 text-primary-foreground" strokeWidth={1.75} aria-hidden="true" />
              The data-protection position
            </h2>
            <div className="mt-3 space-y-3 text-[0.9375rem] leading-relaxed text-primary-foreground/85">
              <p>
                Roles and applications are stored in Firestore when the rules are deployed, and a copy is kept in this browser so the desk still opens if the cloud request does not return.
              </p>
              <p>
                This app does not receive the employer’s training data. A career-page role opens on the employer’s site.
              </p>
              <p className="border-t border-primary-foreground/20 pt-3 text-[0.875rem]">
                This is the position the platform is built to. It is not a legal document, and no lawyer has reviewed
                this preview.
              </p>
            </div>
          </article>

          <article id="limits" className="scroll-mt-24">
            <h2 className="text-[1.375rem]">What is operating, and what is not</h2>
            <ul className="mt-3 space-y-2 text-[0.9375rem] leading-relaxed text-muted-foreground">
              {[
                'Sign-in is Firebase Authentication. There is no shared demo password.',
                'Career-page roles are copied from public Greenhouse and Lever boards. Titles and apply links are theirs.',
                'Posting a role and applying are free. AI WorkHub does not charge a fee.',
                'Firestore rules are in the repository and must be deployed before cloud reads replace the copy stored on this device.',
                'Academy certificates are records of courses completed here. They are not government credentials.',
              ].map((l) => (
                <li key={l} className="flex gap-2.5">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-electric" aria-hidden="true" />
                  {l}
                </li>
              ))}
            </ul>
          </article>

          <div className="flex flex-col gap-3 border-t border-border pt-6 sm:flex-row">
            <Link
              to="/help"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-electric px-5 text-[0.875rem] font-semibold text-electric-foreground transition-colors hover:bg-electric/90"
            >
              Report a problem
              <ArrowRight className="size-4" strokeWidth={2.25} aria-hidden="true" />
            </Link>
            <Link
              to="/signup"
              className="inline-flex h-11 items-center justify-center rounded-md border border-input px-5 text-[0.875rem] font-semibold transition-colors hover:bg-secondary"
            >
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
