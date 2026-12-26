import { useState } from 'react'
import {
  X,
  Printer,
  Copy,
  Award,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Brand } from '@/components/Brand'
import type { WorkerCertificate } from '@/lib/certificates'
import { toast } from 'sonner'

interface OfficialCertificateModalProps {
  cert: WorkerCertificate
  onClose: () => void
}

export function OfficialCertificateModal({
  cert,
  onClose,
}: OfficialCertificateModalProps) {
  const [copied, setCopied] = useState(false)

  function handlePrint() {
    window.print()
  }

  function handleCopyCode() {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(cert.verificationCode)
      setCopied(true)
      toast.success(`Credential ID copied: ${cert.verificationCode}`)
      setTimeout(() => setCopied(false), 3000)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-3xl my-6 bg-card rounded-2xl border-2 border-electric/40 shadow-2xl p-6 sm:p-10">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close certificate"
          className="absolute top-5 right-5 rounded-full p-2 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors print:hidden"
        >
          <X className="size-5" />
        </button>

        {/* The Printable Certificate Container */}
        <div
          id="official-certificate-frame"
          className="relative rounded-2xl border-8 border-double border-electric/50 bg-gradient-to-b from-card via-background to-card p-6 sm:p-10 text-center shadow-inner overflow-hidden"
          style={{
            backgroundImage: `radial-gradient(circle at 50% 50%, color-mix(in oklch, var(--electric) 4%, transparent) 0%, transparent 80%)`,
          }}
        >
          {/* Subtle Security Guilloche Background Watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.03] select-none flex items-center justify-center"
          >
            <ShieldCheck className="size-96" />
          </div>

          {/* Top Company Brand & Accreditation Header */}
          <div className="flex flex-col items-center justify-center">
            <div className="scale-125 mb-3">
              <Brand />
            </div>
            <p className="font-label text-[0.6875rem] font-bold tracking-[0.25em] text-electric uppercase">
              Global Institute for Human AI Calibration &amp; Alignment
            </p>
            <p className="text-[0.625rem] text-muted-foreground tracking-wider uppercase mt-0.5">
              Accredited Quality Standard ISO/IEC 23894 · AI Governance
            </p>
          </div>

          {/* Decorative Gold Separator */}
          <div className="my-5 flex items-center justify-center gap-3">
            <div className="h-px w-20 bg-gradient-to-r from-transparent via-electric/60 to-transparent" />
            <Award className="size-5 text-amber-500 animate-pulse" />
            <div className="h-px w-20 bg-gradient-to-r from-transparent via-electric/60 to-transparent" />
          </div>

          {/* Main Certificate Title */}
          <h2 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-foreground uppercase">
            Certificate of Professional Competency
          </h2>
          <p className="mt-1 text-xs font-semibold text-muted-foreground tracking-wide">
            Official Production Qualification &amp; Rubric Mastery
          </p>

          <p className="mt-5 text-xs text-muted-foreground italic">
            This certifies that
          </p>

          {/* Recipient Full Name */}
          <div className="my-2 inline-block border-b-2 border-electric px-8 py-1.5">
            <span className="font-display text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              {cert.workerName}
            </span>
          </div>

          <p className="mt-3 max-w-lg mx-auto text-xs leading-relaxed text-muted-foreground">
            has satisfied all curriculum standards, met the calibration threshold, and passed the official production examination for
          </p>

          {/* Course Subject & Qualification */}
          <div className="mt-2 rounded-xl bg-electric/10 border border-electric/30 py-3 px-4 max-w-md mx-auto">
            <h3 className="font-display text-base sm:text-lg font-bold text-electric">
              {cert.courseTitle}
            </h3>
            <p className="text-[0.6875rem] text-foreground font-medium mt-0.5">
              Domain Category: {cert.category}
            </p>
          </div>

          {/* Performance & Calibration Metrics */}
          <div className="mt-6 grid grid-cols-3 gap-3 border-y border-border py-3.5 max-w-lg mx-auto text-xs bg-secondary/20 rounded-lg">
            <div>
              <p className="text-[0.625rem] text-muted-foreground uppercase font-semibold">Calibration Score</p>
              <p className="text-base font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                {cert.score}%
              </p>
              <span className="text-[0.5625rem] text-muted-foreground font-medium">Distinction</span>
            </div>
            <div>
              <p className="text-[0.625rem] text-muted-foreground uppercase font-semibold">Credential Status</p>
              <p className="text-xs font-bold text-foreground flex items-center justify-center gap-1 mt-1">
                <CheckCircle2 className="size-3.5 text-emerald-500" />
                Verified Active
              </p>
              <span className="text-[0.5625rem] text-muted-foreground font-medium">Lifetime Registry</span>
            </div>
            <div>
              <p className="text-[0.625rem] text-muted-foreground uppercase font-semibold">Date of Issuance</p>
              <p className="text-xs font-bold text-foreground mt-1">
                {new Date(cert.issuedAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </p>
              <span className="text-[0.5625rem] text-muted-foreground font-medium">Certified Date</span>
            </div>
          </div>

          {/* Skills Badges */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
            {cert.skillsAwarded.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1 rounded-md bg-secondary border border-border px-2 py-0.5 text-[0.625rem] font-bold text-foreground"
              >
                <Sparkles className="size-2.5 text-electric" />
                {skill}
              </span>
            ))}
          </div>

          {/* Official Signatures Section */}
          <div className="mt-8 grid grid-cols-2 gap-8 border-t border-dashed border-border pt-5 max-w-md mx-auto text-center">
            <div>
              <div className="font-serif italic text-base text-foreground border-b border-border/80 pb-1 font-bold">
                Dr. Alistair Vance
              </div>
              <p className="text-[0.6875rem] font-bold text-foreground mt-1">Dr. Alistair Vance</p>
              <p className="text-[0.5625rem] text-muted-foreground">Chief AI Alignment Officer, AI WorkHub</p>
            </div>
            <div>
              <div className="font-serif italic text-base text-foreground border-b border-border/80 pb-1 font-bold">
                Pooja Iyer
              </div>
              <p className="text-[0.6875rem] font-bold text-foreground mt-1">Pooja Iyer</p>
              <p className="text-[0.5625rem] text-muted-foreground">Director of Human Evaluation Standards</p>
            </div>
          </div>

          {/* Secure Verification Footer Bar with QR / Registry Info */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/40 p-3 text-left">
            <div>
              <p className="text-[0.5625rem] font-bold uppercase tracking-wider text-muted-foreground">
                Cryptographic Credential ID
              </p>
              <p className="font-mono text-xs font-bold text-electric">
                {cert.verificationCode}
              </p>
              <p className="text-[0.5625rem] text-muted-foreground">
                Publicly verifiable at <span className="underline">aiworkhub.org/academy#verify-credential</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1 rounded border border-border bg-card px-2.5 py-1 text-[0.6875rem] font-semibold text-foreground hover:bg-secondary transition-colors print:hidden"
              >
                <Copy className="size-3" />
                {copied ? 'Copied!' : 'Copy ID'}
              </button>
              <div className="size-10 rounded border border-border bg-background p-1 flex items-center justify-center">
                <ShieldCheck className="size-6 text-amber-500" />
              </div>
            </div>
          </div>
        </div>

        {/* Modal Controls Bar */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <p className="text-xs text-muted-foreground">
            Print this certificate or save it as a high-resolution PDF for job applications and client dossiers.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-md border border-input bg-card px-4 py-2 text-xs font-semibold hover:bg-secondary text-foreground shadow-sm transition-all"
            >
              <Printer className="size-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-md bg-electric px-5 py-2 text-xs font-bold text-electric-foreground hover:bg-electric/90 shadow-md transition-all"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
