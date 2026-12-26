import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'

/* A question that opens in place. A native <details> is used rather than a
   scripted accordion so the open state, the keyboard and the find-in-page
   behaviour are the browser's own. */

export const faqs = [
  {
    q: 'What does a trainer need before a first project?',
    a: 'An account. The company sees the name, email, languages, and note you submit with the application. There is no identity-document check in this product.',
  },
  {
    q: 'How does a company start?',
    a: 'A company creates an account, posts a role with a description and a budget, and reviews the applications that arrive.',
  },
  {
    q: 'Is there a minimum batch size?',
    a: 'No. A company can post one role. There is no quoted batch and no per-item rate set by the site.',
  },
  {
    q: 'How is quality checked when several people apply?',
    a: 'It is not scored here. The company reads each application and sets a status.',
  },
  {
    q: 'Does AI WorkHub charge a fee?',
    a: 'No. Creating an account, posting a role, and applying are free. Pay from an employer, if a listing names any, is arranged with that employer.',
  },
  {
    q: 'Where does the work come from, and where is it done?',
    a: 'Work is remote and project-based. Trainers are recruited first in India, in the languages the projects need; companies work with the team from their own time zone through the dashboard.',
  },
]

export function Faq({
  items = faqs,
  heading = 'Questions people ask before signing up',
  className,
}: {
  items?: { q: string; a: string }[]
  heading?: string
  className?: string
}) {
  return (
    <div className={cn('grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-14', className)}>
      <div>
        <h2 className="text-[clamp(1.7rem,3.2vw,2.5rem)]">{heading}</h2>
        <p className="mt-3 max-w-xs text-muted-foreground">
          If the answer is not here, the help page covers verification, reporting and what the platform stores. Best
          read next to{' '}
          <Link to="/trust" className="font-semibold text-foreground underline underline-offset-4">
            the trust page
          </Link>
          .
        </p>
        <Link
          to="/help"
          className="mt-5 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold underline underline-offset-4 hover:text-muted-foreground"
        >
          Support and documentation
          <ArrowRight className="size-4" strokeWidth={2.25} aria-hidden="true" />
        </Link>
      </div>
      <div className="divide-y divide-border border-y border-border">
        {items.map((f) => (
          <details key={f.q} className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[0.9375rem] font-semibold marker:content-none [&::-webkit-details-marker]:hidden">
              {f.q}
              <span
                aria-hidden="true"
                className="grid size-7 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition-transform duration-200 group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="max-w-prose pb-5 text-[0.875rem] leading-relaxed text-muted-foreground">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  )
}
