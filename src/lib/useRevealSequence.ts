import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useReducedMotion } from '@/lib/useReducedMotion'

/* A sequence that plays once, when its element first reaches the viewport, and
   then stops watching. `active` is the number of items that have arrived: the
   items before it animate, the ones from it on are drawn already — so nothing
   that carries content is ever waiting on a scroll to become readable. Where
   motion is off, everything is active from the first paint.

   `alreadySeen` is true when the element was on screen at first paint: the
   sequence still runs (so the animation is the same), but from the page's own
   start rather than from an observer. */
export function useRevealSequence(count: number, gapMs = 220) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const [active, setActive] = useState(0)

  useEffect(() => {
    if (reduced) {
      setActive(count)
      return
    }
    const el = ref.current
    if (!el) {
      setActive(count)
      return
    }

    /* On screen at first paint: run the sequence now, with no observer to wait
       for a scroll that has already happened. */
    const box = el.getBoundingClientRect()
    if (box.top < window.innerHeight * 0.92) {
      const timers = Array.from({ length: count }, (_, i) =>
        window.setTimeout(() => setActive(i + 1), 80 + i * gapMs)
      )
      return () => timers.forEach((t) => window.clearTimeout(t))
    }

    if (typeof IntersectionObserver === 'undefined') {
      setActive(count)
      return
    }

    const timers: number[] = []
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        observer.disconnect()
        for (let i = 0; i < count; i += 1) {
          timers.push(window.setTimeout(() => setActive(i + 1), i * gapMs))
        }
      },
      { threshold: 0.2 }
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      timers.forEach((t) => window.clearTimeout(t))
    }
  }, [count, reduced, gapMs])

  return { ref, active, reduced }
}

/** The start delay of one item in a stagger, as a custom property. */
export function stagger(index: number, stepMs = 90): CSSProperties {
  return { '--stagger': `${index * stepMs}ms` } as CSSProperties
}
