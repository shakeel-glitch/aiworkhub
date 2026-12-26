/* The mark: a rounded navy tile carrying one continuous stroke that draws an A
   and a W, ending at a blue node and a violet node — people joining the work.
   Drawn once here as an inline SVG so it scales from the favicon to the footer;
   public/favicon.svg is the same tile with the same two nodes. The name is set
   beside it in the heading face. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" className={className} fill="none">
      <rect width="32" height="32" rx="9" fill="var(--primary)" />
      <path
        d="M7.6 23.4 12.4 9.6l4 10.4 4-10.4 4.8 13.8"
        stroke="var(--primary-foreground)"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="7.6" cy="23.4" r="2.5" fill="var(--electric)" />
      <circle cx="25.2" cy="23.4" r="2.1" fill="var(--wash-violet)" />
    </svg>
  )
}

export function Brand({
  className,
  showName = true,
}: {
  className?: string
  showName?: boolean
}) {
  return (
    <span className={['inline-flex items-center gap-2.5', className].filter(Boolean).join(' ')}>
      <BrandMark className="size-8 shrink-0" />
      {showName && (
        <span className="font-display text-[1.0625rem] font-extrabold tracking-[-0.035em] transition-opacity group-hover:opacity-80">
          AI WorkHub
        </span>
      )}
    </span>
  )
}
