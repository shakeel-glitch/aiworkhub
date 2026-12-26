import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  ArrowRight,
  Award,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Printer,
  Search,
  X,
  ShieldCheck,
  Settings,
  Play,
  Video,
  CheckSquare,
  Square,
  FileText,
  Edit3,
  User,
} from 'lucide-react'
import {
  getAcademyCourses,
  saveAcademyCourse,
  issueCertificate,
  verifyCertificateCode,
  markCourseVideoCompleted,
  isCourseVideoCompleted,
  type AcademyCourse,
  type WorkerCertificate,
} from '@/lib/certificates'
import { OfficialCertificateModal } from '@/components/OfficialCertificateModal'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

export default function Academy() {
  const { user, userProfile } = useAuth()
  const navigate = useNavigate()

  const [courses, setCourses] = useState<AcademyCourse[]>([])
  const [activeQuizCourse, setActiveQuizCourse] = useState<AcademyCourse | null>(null)
  const [trainingCourse, setTrainingCourse] = useState<AcademyCourse | null>(null)
  const [activeLessonIdx, setActiveLessonIdx] = useState(0)

  // Quiz State
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([])
  const [quizFinished, setQuizFinished] = useState(false)
  const [quizScore, setQuizScore] = useState(0)
  const [issuedCert, setIssuedCert] = useState<WorkerCertificate | null>(null)
  const [showOfficialModal, setShowOfficialModal] = useState(false)

  // Admin Course Edit State
  const [editingCourse, setEditingCourse] = useState<AcademyCourse | null>(null)
  const [editVideoUrl, setEditVideoUrl] = useState('')
  const [editInstructor, setEditInstructor] = useState('')
  const [editVideoDuration, setEditVideoDuration] = useState('')

  // Verification lookup tool state
  const [verifyCode, setVerifyCode] = useState('')
  const [lookupResult, setLookupResult] = useState<WorkerCertificate | null | 'NOT_FOUND'>(null)

  useEffect(() => {
    document.title = 'The Academy & Qualifications — AI WorkHub'
    setCourses(getAcademyCourses())
  }, [])

  function startTrainingMode(course: AcademyCourse) {
    setTrainingCourse(course)
    setActiveLessonIdx(0)
  }

  function handleMarkVideoComplete(courseId: string) {
    if (user) {
      markCourseVideoCompleted(user.uid, courseId)
      toast.success('Video training marked as completed! You can now take the certification exam.')
    }
  }

  function startQuiz(course: AcademyCourse) {
    if (!user) {
      toast.info('Sign in to save a course record on your account.')
      navigate('/login')
      return
    }
    setActiveQuizCourse(course)
    setCurrentQuestionIdx(0)
    setSelectedAnswers([])
    setQuizFinished(false)
    setQuizScore(0)
    setIssuedCert(null)
  }

  function handleSelectOption(optIdx: number) {
    if (!activeQuizCourse) return
    const updated = [...selectedAnswers]
    updated[currentQuestionIdx] = optIdx
    setSelectedAnswers(updated)
  }

  function handleNextQuestion() {
    if (!activeQuizCourse) return
    if (selectedAnswers[currentQuestionIdx] === undefined) {
      toast.error('Please select an answer to proceed.')
      return
    }

    if (currentQuestionIdx < activeQuizCourse.questions.length - 1) {
      setCurrentQuestionIdx((prev) => prev + 1)
    } else {
      let correct = 0
      activeQuizCourse.questions.forEach((q, idx) => {
        if (selectedAnswers[idx] === q.correctAnswer) {
          correct++
        }
      })
      const finalScore = Math.round((correct / activeQuizCourse.questions.length) * 100)
      setQuizScore(finalScore)
      setQuizFinished(true)

      if (finalScore >= 80) {
        const cert = issueCertificate(
          user?.uid || 'guest-trainer',
          user?.displayName || 'Certified AI Trainer',
          activeQuizCourse,
          finalScore
        )
        setIssuedCert(cert)
        toast.success(`Congratulations! You passed with ${finalScore}% and earned your certificate!`)
      } else {
        toast.error(`Score: ${finalScore}%. Passing requires at least 80%. Review the video training and try again!`)
      }
    }
  }

  function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault()
    if (!verifyCode.trim()) return
    const found = verifyCertificateCode(verifyCode.trim())
    if (found) {
      setLookupResult(found)
      toast.success('Certificate verified successfully!')
    } else {
      setLookupResult('NOT_FOUND')
      toast.error('Credential code not found in registry.')
    }
  }

  function openEditModal(course: AcademyCourse) {
    setEditingCourse(course)
    setEditVideoUrl(course.videoUrl || '')
    setEditInstructor(course.instructor || 'Senior AI Alignment Specialist')
    setEditVideoDuration(course.videoDuration || '18 min video training')
  }

  function handleSaveCourseEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editingCourse) return

    const updated: AcademyCourse = {
      ...editingCourse,
      videoUrl: editVideoUrl.trim() || undefined,
      instructor: editInstructor.trim() || undefined,
      videoDuration: editVideoDuration.trim() || undefined,
    }

    saveAcademyCourse(updated)
    setCourses(getAcademyCourses())
    if (trainingCourse?.id === updated.id) {
      setTrainingCourse(updated)
    }
    setEditingCourse(null)
    toast.success(`Video and syllabus for "${updated.title}" updated successfully!`)
  }

  // Format embed URL for YouTube if standard watch link is pasted
  function formatEmbedUrl(url?: string): string {
    if (!url) return 'https://www.youtube.com/embed/aircAruvnKk'
    if (url.includes('youtube.com/watch?v=')) {
      const videoId = url.split('v=')[1]?.split('&')[0]
      return `https://www.youtube.com/embed/${videoId}`
    }
    if (url.includes('youtu.be/')) {
      const videoId = url.split('youtu.be/')[1]?.split('?')[0]
      return `https://www.youtube.com/embed/${videoId}`
    }
    return url
  }

  return (
    <main>
      {/* Interactive Training Mode Player Modal */}
      {trainingCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-4xl rounded-2xl border border-border bg-card p-6 shadow-2xl my-6">
            <button
              type="button"
              onClick={() => setTrainingCourse(null)}
              className="absolute top-4 right-4 rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground z-10"
            >
              <X className="size-5" />
            </button>

            <div className="border-b border-border pb-3">
              <div className="flex items-center gap-2 text-xs font-bold text-electric">
                <Video className="size-4" />
                <span>Interactive Training Mode · {trainingCourse.category}</span>
              </div>
              <h2 className="mt-1 text-xl font-extrabold text-foreground">{trainingCourse.title}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <User className="size-3.5" />
                  {trainingCourse.instructor || 'AI Alignment & Data Specialist'}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Clock className="size-3.5" />
                  {trainingCourse.videoDuration || `${trainingCourse.minutes} min curriculum`}
                </span>
              </div>
            </div>

            <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_300px]">
              {/* Video Player Column */}
              <div>
                <div className="aspect-video w-full overflow-hidden rounded-xl bg-black border border-border shadow-md">
                  {trainingCourse.videoUrl ? (
                    <iframe
                      src={formatEmbedUrl(trainingCourse.videoUrl)}
                      title={trainingCourse.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="size-full"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center px-6 text-center text-sm text-white/70">
                      No training video has been added for this module.
                    </div>
                  )}
                </div>

                {/* Rubric Summary & Notes */}
                <div className="mt-4 rounded-xl border border-border bg-secondary/30 p-4">
                  <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <FileText className="size-3.5 text-electric" />
                    Rubric Guidelines Summary
                  </h4>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                    {trainingCourse.rubricSummary || trainingCourse.description}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {trainingCourse.skillsAwarded.map((s) => (
                      <span key={s} className="rounded bg-background border border-border px-2 py-0.5 text-[0.625rem] font-semibold text-foreground">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Curriculum Lessons & Examination Action */}
              <div className="flex flex-col justify-between rounded-xl border border-border bg-secondary/20 p-4">
                <div>
                  <h4 className="text-xs font-bold text-foreground mb-3 flex items-center justify-between">
                    <span>Course Lessons</span>
                    <span className="text-[0.6875rem] font-normal text-muted-foreground">
                      {trainingCourse.curriculum?.length || 3} Lessons
                    </span>
                  </h4>

                  <ul className="space-y-2">
                    {(
                      trainingCourse.curriculum || [
                        { id: '1', title: 'Rubric Overview & Principles', duration: '5:40', summary: 'Baseline criteria and truthfulness thresholds.' },
                        { id: '2', title: 'Edge Cases & Conflict Resolution', duration: '7:15', summary: 'How to score amodal boundaries and ambiguous tokens.' },
                        { id: '3', title: 'Quality Calibration & Test Walkthrough', duration: '6:10', summary: 'Reviewing gold standard passes vs rejections.' },
                      ]
                    ).map((lesson, idx) => (
                      <li
                        key={lesson.id}
                        onClick={() => setActiveLessonIdx(idx)}
                        className={cn(
                          'rounded-lg p-2.5 text-xs cursor-pointer border transition-all',
                          activeLessonIdx === idx
                            ? 'border-electric bg-electric/10 text-foreground font-semibold shadow-sm'
                            : 'border-border/60 bg-card hover:bg-secondary text-muted-foreground'
                        )}
                      >
                        <div className="flex items-center justify-between text-[0.6875rem]">
                          <span className="font-bold text-electric">Lesson {idx + 1}</span>
                          <span className="text-muted-foreground">{lesson.duration}</span>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-foreground">{lesson.title}</p>
                        <p className="text-[0.6875rem] text-muted-foreground mt-0.5 line-clamp-1">{lesson.summary}</p>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 border-t border-border pt-4 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => handleMarkVideoComplete(trainingCourse.id)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-border bg-card p-2 text-xs font-semibold hover:bg-secondary text-foreground"
                  >
                    {user && isCourseVideoCompleted(user.uid, trainingCourse.id) ? (
                      <>
                        <CheckSquare className="size-3.5 text-emerald-500" />
                        Video Training Completed ✓
                      </>
                    ) : (
                      <>
                        <Square className="size-3.5 text-muted-foreground" />
                        Mark Video Completed
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTrainingCourse(null)
                      startQuiz(trainingCourse)
                    }}
                    className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-md bg-electric px-4 text-xs font-bold text-electric-foreground hover:bg-electric/90 shadow-md"
                  >
                    <Award className="size-4" />
                    Take Certification Exam
                    <ArrowRight className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Video & Course Edit Modal */}
      {editingCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setEditingCourse(null)}
              className="absolute top-4 right-4 rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="size-5" />
            </button>

            <div className="flex items-center gap-2 text-xs font-bold text-purple-600 dark:text-purple-400 mb-1">
              <Edit3 className="size-4" />
              <span>Admin Module Editor</span>
            </div>
            <h3 className="text-base font-bold text-foreground">
              Edit Video Lecture & Syllabus for "{editingCourse.title}"
            </h3>

            <form onSubmit={handleSaveCourseEdit} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-foreground">
                  Video URL (YouTube, Vimeo, Loom, or direct MP4)
                </label>
                <input
                  type="url"
                  required
                  value={editVideoUrl}
                  onChange={(e) => setEditVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground">Instructor Name & Title</label>
                <input
                  type="text"
                  value={editInstructor}
                  onChange={(e) => setEditInstructor(e.target.value)}
                  placeholder="e.g. Dr. Anita Sen · AI Alignment Lead"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground">Video Duration</label>
                <input
                  type="text"
                  value={editVideoDuration}
                  onChange={(e) => setEditVideoDuration(e.target.value)}
                  placeholder="e.g. 18 min video training"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setEditingCourse(null)}
                  className="rounded-md border border-input px-3.5 py-1.5 text-xs font-semibold hover:bg-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-electric px-4 py-1.5 text-xs font-semibold text-electric-foreground hover:bg-electric/90"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Interactive Quiz / Assessment Modal */}
      {activeQuizCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-xl rounded-2xl border border-border bg-card p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setActiveQuizCourse(null)}
              className="absolute top-4 right-4 rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="size-5" />
            </button>

            {!quizFinished ? (
              <div>
                <div className="flex items-center gap-2 text-xs text-electric font-semibold">
                  <Award className="size-4" />
                  <span>Skills Assessment · {activeQuizCourse.category}</span>
                </div>
                <h3 className="mt-1 text-base font-bold text-foreground">
                  {activeQuizCourse.title}
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Question {currentQuestionIdx + 1} of {activeQuizCourse.questions.length} · 80% passing grade required
                </p>

                {/* Question Prompt */}
                <div className="mt-4 rounded-lg bg-secondary/50 p-4 border border-border">
                  <p className="text-sm font-semibold leading-relaxed">
                    {activeQuizCourse.questions[currentQuestionIdx].prompt}
                  </p>
                </div>

                {/* Options */}
                <div className="mt-4 space-y-2">
                  {activeQuizCourse.questions[currentQuestionIdx].options.map((opt, optIdx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSelectOption(optIdx)}
                      className={cn(
                        'w-full text-left rounded-lg border p-3 text-xs font-medium transition-all',
                        selectedAnswers[currentQuestionIdx] === optIdx
                          ? 'border-electric bg-electric/10 text-foreground font-semibold shadow-sm'
                          : 'border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className={cn(
                            'flex size-5 shrink-0 items-center justify-center rounded-full border text-[0.6875rem] font-bold',
                            selectedAnswers[currentQuestionIdx] === optIdx
                              ? 'border-electric bg-electric text-electric-foreground'
                              : 'border-border text-muted-foreground'
                          )}
                        >
                          {String.fromCharCode(65 + optIdx)}
                        </span>
                        <span>{opt}</span>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      const c = activeQuizCourse
                      setActiveQuizCourse(null)
                      startTrainingMode(c)
                    }}
                    className="text-xs font-semibold text-muted-foreground hover:text-foreground flex items-center gap-1"
                  >
                    <Video className="size-3.5" />
                    Review Video Training
                  </button>
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="inline-flex items-center gap-1.5 rounded-md bg-electric px-4 py-2 text-xs font-semibold text-electric-foreground hover:bg-electric/90"
                  >
                    {currentQuestionIdx < activeQuizCourse.questions.length - 1 ? 'Next Question' : 'Submit & Grade'}
                    <ArrowRight className="size-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              /* Quiz Finished Screen */
              <div className="text-center py-4">
                {quizScore >= 80 ? (
                  <div>
                    <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      <Award className="size-8" />
                    </div>
                    <h3 className="mt-3 text-xl font-extrabold text-foreground">
                      Qualification Passed!
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      You scored <strong className="text-foreground">{quizScore}%</strong> on the {activeQuizCourse.title} rubric assessment.
                    </p>

                    {issuedCert && (
                      <div className="mt-4 rounded-xl border border-electric/30 bg-gradient-to-br from-card via-background to-electric/5 p-4 text-left">
                        <div className="flex items-center justify-between gap-2 border-b border-border/80 pb-2">
                          <span className="font-display font-extrabold text-sm text-electric">AI WORKHUB CERTIFIED</span>
                          <span className="font-mono text-[0.625rem] font-bold text-muted-foreground">
                            {issuedCert.verificationCode}
                          </span>
                        </div>
                        <p className="mt-2 text-xs font-bold text-foreground">{issuedCert.courseTitle}</p>
                        <p className="text-[0.6875rem] text-muted-foreground">Awarded to: <strong>{issuedCert.workerName}</strong></p>
                        <p className="text-[0.6875rem] text-muted-foreground">Passing Score: <strong className="text-emerald-600 dark:text-emerald-400">{issuedCert.score}%</strong></p>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {issuedCert.skillsAwarded.map((s) => (
                            <span key={s} className="rounded bg-secondary px-1.5 py-0.5 text-[0.625rem] font-medium text-secondary-foreground">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setShowOfficialModal(true)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-electric px-4 py-2 text-xs font-bold text-electric-foreground hover:bg-electric/90 shadow-sm"
                      >
                        <Award className="size-3.5" />
                        View Official Certificate
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowOfficialModal(true)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-input px-3.5 py-2 text-xs font-semibold hover:bg-secondary"
                      >
                        <Printer className="size-3.5" />
                        Print / Download PDF
                      </button>
                      <Link
                        to="/dashboard"
                        className="inline-flex items-center gap-1.5 rounded-md border border-border px-4 py-2 text-xs font-semibold text-foreground hover:bg-secondary"
                      >
                        Go to Dashboard
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-destructive/15 text-destructive">
                      <X className="size-8" />
                    </div>
                    <h3 className="mt-3 text-xl font-extrabold text-foreground">
                      Rubric Assessment Not Passed
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      You scored <strong>{quizScore}%</strong>. A minimum of 80% is required to earn this certificate credential.
                    </p>
                    <div className="mt-6 flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => startQuiz(activeQuizCourse)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-foreground px-4 py-2 text-xs font-semibold text-background hover:opacity-90"
                      >
                        Retake Assessment
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const c = activeQuizCourse
                          setActiveQuizCourse(null)
                          startTrainingMode(c)
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md border border-input px-4 py-2 text-xs font-semibold hover:bg-secondary"
                      >
                        <Video className="size-3.5" />
                        Watch Video Training
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Hero Header */}
      <section className="relative overflow-hidden border-b border-border">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(60% 80% at 15% 0%, color-mix(in oklch, var(--electric) 14%, transparent), transparent 70%)',
          }}
        />
        <div className="relative mx-auto grid w-full max-w-content gap-10 px-gutter py-section lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="font-label text-[0.6875rem] font-semibold tracking-[0.16em] text-electric uppercase">
                The Academy & Certifications
              </span>
              {userProfile?.role === 'admin' && (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1 rounded bg-purple-500/15 px-2 py-0.5 text-[0.625rem] font-bold text-purple-600 dark:text-purple-400 hover:underline"
                >
                  <Settings className="size-3" />
                  Admin Console
                </Link>
              )}
            </div>

            <h1 className="mt-2 text-[length:var(--hero-mobile)] leading-[var(--heading-line)] md:text-[clamp(2.3rem,3.8vw,3.4rem)]">
              Interactive video training and verifiable credentials.
            </h1>
            <p className="mt-4 max-w-lg text-[1.0625rem] text-muted-foreground">
              Watch structured video lectures taught by alignment leads, review real production rubrics, and pass interactive examinations. Certified trainers get prioritized project assignment.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a
                href="#courses"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-electric px-5 text-[0.9375rem] font-semibold text-electric-foreground transition-colors hover:bg-electric/90"
              >
                Browse Video Qualifications
                <ArrowRight className="size-4" strokeWidth={2.25} aria-hidden="true" />
              </a>
              <a
                href="#verify-credential"
                className="inline-flex h-12 items-center justify-center rounded-md border border-input px-5 text-[0.9375rem] font-semibold transition-colors hover:bg-secondary"
              >
                Verify a Certificate ID
              </a>
            </div>
          </div>

          {/* Real Credential Demonstration Card */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-raised">
            <div className="flex items-center justify-between">
              <p className="font-display text-[0.9375rem] font-bold">Official Credential Standard</p>
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[0.625rem] font-bold text-emerald-600 dark:text-emerald-400 uppercase">
                Verified
              </span>
            </div>
            <div className="mt-4 flex items-center gap-5">
              <div className="flex size-20 shrink-0 items-center justify-center rounded-full border-4 border-electric/40 bg-electric/10 text-electric font-display text-2xl font-black">
                96%
              </div>
              <div>
                <p className="text-[0.875rem] font-bold">Certified AI Evaluator</p>
                <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">
                  Scored against truthfulness and red-teaming guidelines. Passing score unlocks direct batch assignments.
                </p>
              </div>
            </div>
            <ul className="mt-5 space-y-2 border-t border-border pt-4 text-[0.8125rem]">
              <li className="flex items-center justify-between text-muted-foreground">
                <span className="flex items-center gap-2">
                  <BadgeCheck className="size-4 text-electric" />
                  <span>RLHF Safety & Red-Teaming</span>
                </span>
                <span className="font-semibold text-foreground">Active</span>
              </li>
              <li className="flex items-center justify-between text-muted-foreground">
                <span className="flex items-center gap-2">
                  <BadgeCheck className="size-4 text-electric" />
                  <span>Indic Language Comprehension</span>
                </span>
                <span className="font-semibold text-foreground">Verified</span>
              </li>
              <li className="flex items-center justify-between text-muted-foreground">
                <span className="flex items-center gap-2">
                  <BadgeCheck className="size-4 text-electric" />
                  <span>Verifiable Credential Registry</span>
                </span>
                <span className="font-mono text-xs font-semibold text-foreground">CERT-AIWH-2026-9812</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Courses List Section */}
      <section id="courses" aria-labelledby="courses-heading" className="mx-auto w-full max-w-content px-gutter py-section">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <h2 id="courses-heading" className="text-[clamp(1.7rem,3.2vw,2.5rem)]">
              Academy Qualifications & Video Modules
            </h2>
            <p className="mt-3 text-muted-foreground">
              Watch the interactive video training sessions, review the rubric criteria, and pass the examination with 80% or higher.
            </p>
          </div>
          <p className="text-[0.8125rem] text-muted-foreground">Free for all registered AI WorkHub trainers</p>
        </div>

        <ol className="mt-8 grid gap-5 md:grid-cols-2">
          {courses.map((course) => (
            <li
              key={course.id}
              className="group flex flex-col justify-between rounded-xl border border-border bg-card p-6 transition-all hover:border-electric/50 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded bg-electric/15 px-2 py-0.5 text-[0.6875rem] font-bold text-electric">
                    {course.category}
                  </span>
                  <span className="flex items-center gap-1 text-[0.75rem] text-muted-foreground">
                    <Clock className="size-3" />
                    {course.videoDuration || `${course.minutes} min`}
                  </span>
                </div>

                <h3 className="mt-3 text-[1.125rem] font-bold">{course.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground font-medium">
                  Instructor: {course.instructor || 'Senior AI Alignment Specialist'}
                </p>
                <p className="mt-2 text-[0.875rem] leading-relaxed text-muted-foreground">
                  {course.description}
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {course.skillsAwarded.map((s) => (
                    <span key={s} className="rounded-md bg-secondary px-2 py-0.5 text-[0.6875rem] font-medium text-secondary-foreground">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-6 border-t border-border pt-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startTrainingMode(course)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-electric px-3.5 py-2 text-xs font-bold text-electric-foreground hover:bg-electric/90 shadow-sm"
                  >
                    <Play className="size-3.5 fill-current" />
                    Video Training
                  </button>

                  <button
                    type="button"
                    onClick={() => startQuiz(course)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-input px-3.5 py-2 text-xs font-semibold hover:bg-secondary text-foreground"
                  >
                    <Award className="size-3.5" />
                    Exam ({course.questions.length} Qs)
                  </button>
                </div>

                {userProfile?.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => openEditModal(course)}
                    className="text-[0.6875rem] font-semibold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1"
                  >
                    <Edit3 className="size-3" />
                    Edit Video
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Credential Verification Lookup Section */}
      <section id="verify-credential" aria-labelledby="verify-heading" className="border-y border-border bg-secondary py-section">
        <div className="mx-auto w-full max-w-content px-gutter">
          <div className="max-w-xl mx-auto text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-electric/15 px-3 py-1 text-xs font-bold text-electric mb-3">
              <ShieldCheck className="size-3.5" />
              Verifiable Credential Registry
            </span>
            <h2 id="verify-heading" className="text-[clamp(1.6rem,3vw,2.2rem)] font-bold">
              Verify an AI WorkHub Certificate
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Employers and recruiters can instantly verify the authenticity of an AI trainer's credential ID.
            </p>

            <form onSubmit={handleVerifyCode} className="mt-6 flex flex-col sm:flex-row gap-2 max-w-md mx-auto">
              <input
                type="text"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="Enter Credential ID (e.g. CERT-AIWH-2026-9812)"
                className="h-11 flex-1 rounded-md border border-input bg-background px-3 text-xs uppercase font-mono"
              />
              <button
                type="submit"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-md bg-electric px-5 text-xs font-semibold text-electric-foreground hover:bg-electric/90"
              >
                <Search className="size-3.5" />
                Verify
              </button>
            </form>

            {lookupResult && lookupResult !== 'NOT_FOUND' && (
              <div className="mt-6 rounded-xl border border-emerald-500/40 bg-card p-5 text-left max-w-md mx-auto shadow-raised">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                  <CheckCircle2 className="size-4" />
                  Verified Active Credential
                </div>
                <p className="mt-2 text-sm font-extrabold text-foreground">{lookupResult.courseTitle}</p>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs border-t border-border pt-2">
                  <div>
                    <dt className="text-muted-foreground">Awarded To</dt>
                    <dd className="font-semibold text-foreground">{lookupResult.workerName}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Rubric Score</dt>
                    <dd className="font-semibold text-emerald-600 dark:text-emerald-400">{lookupResult.score}%</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Credential ID</dt>
                    <dd className="font-mono font-bold text-foreground">{lookupResult.verificationCode}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Issue Date</dt>
                    <dd className="font-semibold">{new Date(lookupResult.issuedAt).toLocaleDateString()}</dd>
                  </div>
                </dl>
              </div>
            )}

            {lookupResult === 'NOT_FOUND' && (
              <div className="mt-4 rounded-lg bg-destructive/10 p-3 text-xs text-destructive max-w-md mx-auto">
                No active credential found matching "{verifyCode}". Please check the ID and try again.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Official Corporate Certificate Modal with Company Logo */}
      {showOfficialModal && issuedCert && (
        <OfficialCertificateModal
          cert={issuedCert}
          onClose={() => setShowOfficialModal(false)}
        />
      )}
    </main>
  )
}
