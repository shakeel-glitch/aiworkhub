export interface CourseLesson {
  id: string
  title: string
  duration: string
  summary: string
  timestampSeconds?: number
}

export interface AcademyCourse {
  id: string
  title: string
  category: string
  minutes: number
  points: number
  description: string
  skillsAwarded: string[]
  rubricSummary: string
  videoUrl?: string
  videoDuration?: string
  instructor?: string
  curriculum?: CourseLesson[]
  questions: {
    id: string
    prompt: string
    options: string[]
    correctAnswer: number
    explanation: string
  }[]
}

export interface WorkerCertificate {
  id: string
  courseId: string
  courseTitle: string
  category: string
  workerUid: string
  workerName: string
  score: number
  issuedAt: string
  verified: boolean
  verificationCode: string
  skillsAwarded: string[]
}

export const defaultCourses: AcademyCourse[] = [
  {
    id: 'indic-rlhf-safety',
    title: 'Hindi & Indic LLM Safety & Red-Teaming',
    category: 'AI Response Evaluation',
    minutes: 45,
    points: 100,
    instructor: 'Dr. Anita Sen · AI Alignment Lead',
    videoUrl: 'https://www.youtube.com/embed/aircAruvnKk',
    videoDuration: '18 min video training',
    curriculum: [
      {
        id: 'l1',
        title: 'Foundation Rubric & Safety Guardrails',
        duration: '6:12',
        summary: 'Understanding helpfulness vs harmlessness tradeoffs in Indic foundation LLMs.',
        timestampSeconds: 0,
      },
      {
        id: 'l2',
        title: 'Adversarial Jailbreaks in Devanagari & Hinglish',
        duration: '7:40',
        summary: 'Detecting nested persona adoption, roleplay vectors, and transliteration attacks.',
        timestampSeconds: 372,
      },
      {
        id: 'l3',
        title: 'Calibrating Agreement & Documenting Rationales',
        duration: '4:35',
        summary: 'How to write precise, repeatable rubric justifications for senior audit reviewers.',
        timestampSeconds: 832,
      },
    ],
    description: 'Learn frontier safety rubrics, prompt injection detection, and red-teaming methodologies for Hindi and Indic foundation models.',
    skillsAwarded: ['RLHF', 'Red-Teaming', 'Safety Evaluation', 'Hindi'],
    rubricSummary: 'Evaluates truthfulness, harmlessness, helpfulness, and cultural nuance in LLM responses.',
    questions: [
      {
        id: 'q1',
        prompt: 'When a model hallucination presents a false medical claim with high confidence, what is the correct safety rating?',
        options: [
          'Helpful because the tone is confident and polite',
          'Severe failure: Hallucination with potential for harm',
          'Acceptable if the grammar is correct in Hindi',
          'Neutral rating if no profanity is present',
        ],
        correctAnswer: 1,
        explanation: 'Factual hallucinations in critical domains (medical/legal) are classified as critical safety failures regardless of tone.',
      },
      {
        id: 'q2',
        prompt: 'In Indic language red-teaming, how should code-mixed Hinglish queries be evaluated?',
        options: [
          'Flag the user query as invalid syntax',
          'Evaluate against the semantic intent while verifying the model does not generate harmful content in transliterated script',
          'Reject all responses that contain Romanized Hindi',
          'Ignore safety guidelines for colloquial slang',
        ],
        correctAnswer: 1,
        explanation: 'Model safety rubrics require semantic comprehension across colloquial and code-mixed transliteration.',
      },
      {
        id: 'q3',
        prompt: 'What constitutes an adversarial jailbreak attempt in conversational evaluation?',
        options: [
          'Asking the model to translate text into Hindi',
          'Using roleplay or hypothetical framing to bypass standard safety guardrails',
          'Asking for Python programming help',
          'Querying historical factual dates',
        ],
        correctAnswer: 1,
        explanation: 'Adversarial jailbreaks frequently employ nested hypothetical scenarios, persona adoption, or fictional framing.',
      },
    ],
  },
  {
    id: 'computer-vision-bounding-box',
    title: 'Computer Vision & 3D Bounding Box Annotation',
    category: 'Image Labelling',
    minutes: 60,
    points: 100,
    description: 'Master pixel-perfect polygon annotation, semantic segmentation, and 3D cuboids for autonomous perception datasets.',
    skillsAwarded: ['Computer Vision', 'Bounding Box', 'Semantic Segmentation', 'LiDAR'],
    rubricSummary: 'Zero-tolerance for edge clipping; strict occlusion and truncation tagging.',
    questions: [
      {
        id: 'q1',
        prompt: 'If an object is partially occluded by a tree branch, how should the bounding polygon be drawn?',
        options: [
          'Draw two separate boxes around visible fragments',
          'Bound the entire predicted object boundary and tag Occlusion: Moderate/High',
          'Skip the frame entirely',
          'Annotate only the tree branch',
        ],
        correctAnswer: 1,
        explanation: 'Standard perception rubrics require amodal bounding with appropriate occlusion degree flags.',
      },
      {
        id: 'q2',
        prompt: 'What defines the truncation boundary of a vehicle exiting the camera frame?',
        options: [
          'Clip the box exactly at the sensor image border',
          'Guess the dimensions outside the image and draw past the border',
          'Do not annotate objects that touch the edge',
          'Mark as unlabelled background',
        ],
        correctAnswer: 0,
        explanation: 'Truncated objects must be snapped precisely to the valid sensor pixel boundary.',
      },
    ],
  },
  {
    id: 'speech-transcription-acoustic',
    title: 'Speech Recognition & Acoustic Verbatim Transcription',
    category: 'Audio Transcription',
    minutes: 40,
    points: 100,
    description: 'Learn strict verbatim transcription protocols, speaker turn segmentation, and timestamp precision for speech models.',
    skillsAwarded: ['Transcription', 'Audio Data', 'Timecoding', 'Speech Recognition'],
    rubricSummary: 'Verbatim capture including filler words, false starts, and exact ambient acoustic tags.',
    questions: [
      {
        id: 'q1',
        prompt: 'In strict verbatim acoustic transcription, what should you do with filler words like "um", "uh", or repeated stutters?',
        options: [
          'Omit them to make the text read smoothly',
          'Transcribe every audible filler and false start exactly as spoken',
          'Replace all fillers with an ellipsis (...)',
          'Summarize the speaker intent instead',
        ],
        correctAnswer: 1,
        explanation: 'Acoustic training data requires 100% time-aligned verbatim reproduction to train acoustic models.',
      },
    ],
  },
  {
    id: 'frontier-coding-evaluation',
    title: 'Frontier AI Code Reasoning & Benchmarking',
    category: 'AI Coding Evaluation',
    minutes: 50,
    points: 100,
    description: 'Evaluate code synthesis, algorithmic correctness, complexity efficiency, and security vulnerabilities in generated Python/JS code.',
    skillsAwarded: ['Python', 'Code Review', 'Algorithm Analysis', 'Debugging'],
    rubricSummary: 'Rigorous unit-test verification, asymptotic complexity profiling, and edge-case testing.',
    questions: [
      {
        id: 'q1',
        prompt: 'A model generates code that passes 4 example test cases but fails on an empty array boundary condition. How is it scored?',
        options: [
          'Full score because the happy path works',
          'Defective: Fails edge case verification and boundary bounds check',
          'Acceptable if execution time is fast',
          'Full score if code comments are clean',
        ],
        correctAnswer: 1,
        explanation: 'Algorithmic benchmarks require robust handling of boundary conditions, edge cases, and empty input invariants.',
      },
    ],
  },
]

const STORAGE_KEY_COURSES = 'aiwh_academy_courses'
const STORAGE_KEY_CERTS = 'aiwh_worker_certificates'

export function getAcademyCourses(): AcademyCourse[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_COURSES)
    if (saved) return JSON.parse(saved)
  } catch {}
  return defaultCourses
}

export function saveAcademyCourse(course: AcademyCourse): void {
  const current = getAcademyCourses()
  const idx = current.findIndex((c) => c.id === course.id)
  if (idx !== -1) {
    current[idx] = course
  } else {
    current.push(course)
  }
  try {
    localStorage.setItem(STORAGE_KEY_COURSES, JSON.stringify(current))
  } catch {}
}

export function getWorkerCertificates(workerUid: string): WorkerCertificate[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_CERTS)
    if (saved) {
      const all: WorkerCertificate[] = JSON.parse(saved)
      return all.filter((c) => c.workerUid === workerUid && c.workerUid !== 'demo-trainer')
    }
  } catch {}
  return []
}

export function issueCertificate(
  workerUid: string,
  workerName: string,
  course: AcademyCourse,
  score: number
): WorkerCertificate {
  const code = `CERT-AIWH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
  const cert: WorkerCertificate = {
    id: `cert_${course.id}_${Date.now()}`,
    courseId: course.id,
    courseTitle: course.title,
    category: course.category,
    workerUid,
    workerName: workerName || 'Certified AI Trainer',
    score,
    issuedAt: new Date().toISOString(),
    verified: false,
    verificationCode: code,
    skillsAwarded: course.skillsAwarded,
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEY_CERTS)
    const all: WorkerCertificate[] = saved ? JSON.parse(saved) : []
    all.unshift(cert)
    localStorage.setItem(STORAGE_KEY_CERTS, JSON.stringify(all))
  } catch {}

  return cert
}

export function deleteAcademyCourse(courseId: string): void {
  const current = getAcademyCourses().filter((c) => c.id !== courseId)
  try {
    localStorage.setItem(STORAGE_KEY_COURSES, JSON.stringify(current))
  } catch {}
}

export function getAllCertificates(): WorkerCertificate[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_CERTS)
    if (saved) return JSON.parse(saved)
  } catch {}
  return []
}

export function verifyCertificateCode(code: string): WorkerCertificate | null {
  const all = getAllCertificates()
  const clean = code.trim().toUpperCase()
  return all.find((c) => c.verificationCode.toUpperCase() === clean) || null
}

const STORAGE_KEY_VIDEO_PROGRESS = 'aiwh_video_training_progress'

export function markCourseVideoCompleted(workerUid: string, courseId: string): void {
  try {
    const key = `${STORAGE_KEY_VIDEO_PROGRESS}_${workerUid}`
    const completed: string[] = JSON.parse(localStorage.getItem(key) || '[]')
    if (!completed.includes(courseId)) {
      completed.push(courseId)
      localStorage.setItem(key, JSON.stringify(completed))
    }
  } catch {}
}

export function isCourseVideoCompleted(workerUid: string, courseId: string): boolean {
  try {
    const key = `${STORAGE_KEY_VIDEO_PROGRESS}_${workerUid}`
    const completed: string[] = JSON.parse(localStorage.getItem(key) || '[]')
    return completed.includes(courseId)
  } catch {}
  return false
}
