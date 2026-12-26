import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '@/lib/useReducedMotion'
import { cn } from '@/lib/utils'

/* The path a project takes on the platform: taken on, interviewed, assigned,
   reviewed, paid. The five nodes sit left to right, and the rule between them
   draws itself. It is a sequence, so it is an ordered list. Where motion is off
   it is drawn from the first paint. */

const stages = [
  { title: 'Taken on', body: 'Skills tested against the rubric' },
  { title: 'Interviewed', body: 'A person, in the language of the work' },
  { title: 'Assigned', body: 'Batch size and a deadline' },
  { title: 'Reviewed', body: 'Control set, agreement, fixes' },
  { title: 'Paid', body: 'Released on the accepted batch' },
]

export function WorkflowDiagram({ className }: { className?: string }) {
  const ref = useRef<HTMLOListElement>(null)
  const reduced = useReducedMotion()
  const [drawn, setDrawn] = useState(false)

  useEffect(() => {
    if (reduced) {
      setDrawn(true)
      return
    }
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setDrawn(true)
      return
    }
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) {
      setDrawn(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setDrawn(true)
          observer.disconnect()
        }
      },
      { threshold: 0.2 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [reduced])

  return (
    <figure className={cn('rounded-xl border border-border bg-card p-5 shadow-raised sm:p-6', className)}>
      <ol ref={ref} className="relative flex flex-col gap-4 sm:flex-row sm:justify-between sm:gap-2">
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-3.5 right-6 left-6 hidden h-px origin-left border-t border-dashed border-foreground/30 sm:block',
            drawn ? 'motion-safe:animate-[draw-rule_900ms_var(--ease-out)_backwards]' : 'motion-safe:opacity-0'
          )}
        />
        {stages.map((s, i) => {
          const isLast = i === stages.length - 1
          return (
            <li key={s.title} className="relative flex flex-1 gap-3 sm:flex-col sm:gap-2">
              <span
                className={cn(
                  'relative z-10 grid size-7 shrink-0 place-items-center rounded-full border text-[0.625rem] font-bold tabular-nums',
                  isLast ? 'border-electric bg-electric text-electric-foreground' : 'border-foreground/25 bg-card text-foreground'
                )}
              >
                {String(i + 1).padStart(2, '0')}
              </span>
              <div className="sm:pr-3">
                <p className="text-[0.9375rem] leading-tight font-bold">{s.title}</p>
                <p className="mt-1 text-[0.75rem] leading-snug text-muted-foreground">{s.body}</p>
              </div>
            </li>
          )
        })}
      </ol>
    </figure>
  )
}
