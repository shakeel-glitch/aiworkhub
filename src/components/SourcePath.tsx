import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useReducedMotion } from '@/lib/useReducedMotion'

/* The path a listing takes from where it was posted to this page, drawn as
   nodes joined by a dashed rule. When the diagram reaches the viewport the
   rules draw left to right and a dot travels along each one, landing on the
   node it reaches — so "source to page" is shown rather than described. The
   "This page" node is the last stop, and the one in electric blue. It is a
   diagram, so it carries an ordered list: the three stops are a sequence.

   Where motion is turned off, or where the diagram is already past on first
   paint, everything is drawn from the start — nothing waits on an observer. */

const stops = [
  { label: 'At the source', title: 'Posted by the employer', body: 'On their own site, board or feed' },
  { label: 'In between', title: 'Read and checked', body: 'Source named, check time stamped beside it' },
  { label: 'This page', title: 'Shown with its link', body: 'Origin and check time visible on the card', last: true },
]

/* Each rule draws for 520ms and its dot follows it; the next rule starts one
   stagger step later, so the two answers overlap and the path reads as one
   movement. The last dot lands on "This page". */
const ruleDelay = (i: number) => 220 + (i - 1) * 180

export function SourcePath() {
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
    /* Anything already on screen at first paint is drawn, not animated in
       from nowhere — the observer is only there for what is further down. */
    const box = el.getBoundingClientRect()
    if (box.top < window.innerHeight * 0.92) {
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
      { threshold: 0.25 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [reduced])

  return (
    <figure className="mt-8">
      <div className="rounded-xl bg-card/90 p-4 shadow-raised ring-1 ring-border sm:p-6">
        <ol ref={ref} className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
          {stops.map((stop, i) => (
            <li key={stop.label} className="flex flex-1 flex-col sm:flex-row sm:items-stretch">
              {/* The rule between two stops, and the dot that rides it. Drawn
                  already when the diagram is not going to animate. */}
              {i > 0 && (
                <span className="relative hidden w-10 shrink-0 items-center sm:flex" aria-hidden="true">
                  <span
                    className={cn(
                      'h-px w-full origin-left border-t border-dashed border-foreground/35',
                      drawn
                        ? 'motion-safe:animate-[draw-rule_var(--motion-mark)_var(--ease-out)_var(--rule-delay)_backwards]'
                        : 'motion-safe:scale-x-0'
                    )}
                    style={{ '--rule-delay': `${ruleDelay(i)}ms` } as CSSProperties}
                  />
                  <span
                    className={cn(
                      'absolute top-1/2 left-0 size-1.5 rounded-full bg-electric',
                      drawn
                        ? 'motion-safe:animate-[slide-dot_calc(var(--stagger-step)*3)_linear_var(--rule-delay)_forwards]'
                        : 'motion-safe:opacity-0'
                    )}
                    style={{ '--rule-delay': `${ruleDelay(i)}ms` } as CSSProperties}
                  />
                </span>
              )}

              <div
                className={cn(
                  'flex-1 rounded-lg border p-3',
                  stop.last ? 'border-electric/50 bg-[color-mix(in_oklch,var(--electric)_8%,transparent)]' : 'border-border bg-background/60',
                  stop.last && drawn && 'motion-safe:animate-[dot-land_var(--motion-mark)_var(--ease-out)_var(--rule-delay)_backwards]'
                )}
                style={stop.last ? ({ '--rule-delay': `${ruleDelay(i)}ms` } as CSSProperties) : undefined}
              >
                <p
                  className={cn(
                    'font-label text-[0.625rem] tracking-[0.14em] uppercase',
                    stop.last ? 'text-foreground' : 'text-muted-foreground'
                  )}
                >
                  {stop.label}
                </p>
                <p className="mt-1.5 font-display text-sm font-semibold tracking-[-0.01em]">{stop.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{stop.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <figcaption className="mt-2 text-xs text-muted-foreground">
        How a listing travels: from the place it was posted, to the card you read here.{' '}
        <Link
          to="/sources"
          className="inline-flex items-center gap-0.5 underline underline-offset-4 hover:text-foreground"
        >
          Read the source policy
          <ArrowUpRight className="size-3" strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </figcaption>
    </figure>
  )
}
