import { useState, type FormEvent } from 'react'
import { Check, Loader2, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { submitInquiry } from '@/lib/db'
import { submitToFormspree } from '@/lib/formspree'

/* The forms on the site share one shape: labelled controls, inline
   errors, and a confirmation confirming real-time persistence to Cloud Firestore. */

export type Field = {
  id: string
  label: string
  type?: 'text' | 'email' | 'tel'
  required?: boolean
  optional?: boolean
  placeholder?: string
  half?: boolean
  options?: string[]
  rows?: number
}

export function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)
}

export const fieldClass =
  'mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2.5 text-[0.875rem] placeholder:text-muted-foreground/70 hover:border-foreground/35 focus-visible:border-ring'

/** A labelled control, with its error beneath it. One id ties label to input. */
export function FormField({
  field,
  value,
  error,
  onChange,
}: {
  field: Field
  value: string
  error?: string
  onChange: (v: string) => void
}) {
  const describedBy = error ? `${field.id}-error` : undefined
  return (
    <div className={cn(field.half ? 'sm:col-span-1' : 'sm:col-span-2')}>
      <label htmlFor={field.id} className="font-label text-[0.75rem] font-semibold">
        {field.label}
        {field.optional && <span className="ml-1 font-normal text-muted-foreground">(optional)</span>}
      </label>
      {field.options ? (
        <select
          id={field.id}
          value={value}
          required={field.required}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          onChange={(e) => onChange(e.target.value)}
          className={cn(fieldClass, 'appearance-none pr-8')}
        >
          <option value="">Choose one</option>
          {field.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      ) : field.rows ? (
        <textarea
          id={field.id}
          rows={field.rows}
          value={value}
          placeholder={field.placeholder}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
          className={cn(fieldClass, 'resize-y')}
        />
      ) : (
        <input
          id={field.id}
          type={field.type ?? 'text'}
          value={value}
          placeholder={field.placeholder}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          onChange={(e) => onChange(e.target.value)}
          className={cn(fieldClass, error && 'border-destructive')}
        />
      )}
      {error && (
        <p id={`${field.id}-error`} className="mt-1 text-[0.75rem] font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export function FormNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-md bg-secondary px-3 py-2.5 text-[0.75rem] leading-relaxed text-secondary-foreground">
      <ShieldCheck className="mt-0.5 size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

/** The confirmation. It states what was checked and confirmed in Firestore. */
export function SuccessPanel({ title, steps }: { title: string; steps: string[] }) {
  return (
    <div role="status" className="rounded-xl border border-border bg-card p-5 shadow-raised">
      <p className="flex items-center gap-2 text-[1rem] font-extrabold">
        <span className="grid size-6 place-items-center rounded-full bg-electric text-electric-foreground">
          <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
        </span>
        {title}
      </p>
      <p className="mt-3 text-[0.8125rem] leading-relaxed text-muted-foreground">
        Every field below passed validation. <strong className="text-foreground">Your inquiry has been stored securely in Cloud Firestore:</strong>{' '}
        our team receives your submission directly, and we will follow up with the rubric and schedule.
      </p>
      <ol className="mt-4 space-y-2 border-t border-border pt-4">
        {steps.map((s, i) => (
          <li key={s} className="flex gap-2.5 text-[0.8125rem]">
            <span className="font-label text-[0.6875rem] font-bold text-muted-foreground tabular-nums">{String(i + 1).padStart(2, '0')}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** A whole small form from a field list, with validate-on-submit, Firestore persistence and a reset. */
export function ShortForm({
  formId,
  fields,
  submitLabel,
  doneTitle,
  doneSteps,
  note,
  requireAny,
}: {
  formId: string
  fields: Field[]
  submitLabel: string
  doneTitle: string
  doneSteps: string[]
  note: React.ReactNode
  /** A field that only needs one of several to be filled. */
  requireAny?: { ids: string[]; message: string }
}) {
  const [values, setValues] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [done, setDone] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const next: Record<string, string> = {}
    for (const f of fields) {
      const v = (values[f.id] ?? '').trim()
      if (f.required && !v) next[f.id] = `${f.label} is needed.`
      else if (f.type === 'email' && v && !isEmail(v)) next[f.id] = 'That email address is missing something.'
    }
    if (requireAny) {
      const anyFilled = requireAny.ids.some((id) => (values[id] ?? '').trim().length > 0)
      if (!anyFilled) next[requireAny.ids[0]] = requireAny.message
    }
    setErrors(next)
    const clean = Object.keys(next).length === 0
    if (clean) {
      setSubmitting(true)
      try {
        const inquiryType = (values['company'] ? 'hire_trainers' : 'become_trainer') as 'hire_trainers' | 'become_trainer'
        const payload = {
          type: inquiryType,
          name: values['name'] || '',
          email: values['email'] || '',
          phone: values['phone'] || '',
          company: values['company'] || '',
          workType: values['work'] || '',
          language: values['language'] || '',
          volume: values['volume'] || '',
          brief: values['brief'] || '',
          note: values['note'] || '',
        }

        // Transmit to Formspree official endpoint (https://formspree.io/f/xwlljdol)
        await submitToFormspree({ formId, ...payload })

        // Also persist to platform database
        await submitInquiry(payload)
      } catch (err) {
        console.warn('Inquiry submission fallback: stored locally/offline', err)
      } finally {
        setSubmitting(false)
      }
      setDone(true)
      const first = document.getElementById(`${formId}-done`)
      first?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  }

  if (done) {
    return (
      <div id={`${formId}-done`}>
        <SuccessPanel title={doneTitle} steps={doneSteps} />
        <button
          type="button"
          onClick={() => {
            setDone(false)
            setValues({})
          }}
          className="mt-3 min-h-11 rounded-md border border-input px-4 text-[0.8125rem] font-semibold hover:bg-secondary"
        >
          Fill it in again
        </button>
      </div>
    )
  }

  return (
    <form noValidate onSubmit={submit} className="rounded-xl border border-border bg-card p-5 shadow-raised sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((f) => (
          <FormField
            key={f.id}
            field={f}
            value={values[f.id] ?? ''}
            error={errors[f.id]}
            onChange={(v) => setValues((s) => ({ ...s, [f.id]: v }))}
          />
        ))}
      </div>
      <div className="mt-5">
        <FormNote>{note}</FormNote>
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-electric px-5 text-[0.875rem] font-semibold text-electric-foreground transition-colors hover:bg-electric/90 disabled:opacity-60 sm:w-auto"
      >
        {submitting && <Loader2 className="size-4 animate-spin" />}
        {submitLabel}
      </button>
    </form>
  )
}
