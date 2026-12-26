/* The example projects the project grid filters over. They are examples, and
   the grid says so; the budgets are the shape a project takes, not a quote. */

export type Project = {
  id: string
  title: string
  category: 'Annotation' | 'Evaluation' | 'Transcription' | 'Multilingual' | 'Prompting'
  blurb: string
  skills: string[]
  language: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  budget: string
  posted: string
  status: 'Open' | 'Shortlisted' | 'Submitted'
  search: string
  companyName?: string
  companyUid?: string
}

export const languages = ['Any language', 'English', 'Hindi', 'Tamil', 'Bengali', 'Marathi', 'Telugu']

export const categories: Project[] = [
  {
    id: 'hindi-redteam',
    title: 'Red-team a Hindi chat model',
    category: 'Evaluation',
    blurb: 'Write prompts that try to trip a model in Hindi, then rate how badly it fails and why.',
    skills: ['Evaluation', 'Hindi', 'Safety'],
    language: 'Hindi',
    level: 'Advanced',
    budget: '₹9,000 / batch',
    posted: 'Posted 2 days ago',
    status: 'Open',
    search: 'redteam red-team evaluation safety hindi chat model',
  },
  {
    id: 'tamil-speech',
    title: 'Transcribe Tamil call-centre audio',
    category: 'Transcription',
    blurb: 'Verbatim transcription and speaker labels across 40 short support calls, with timestamps.',
    skills: ['Transcription', 'Tamil', 'Audio'],
    language: 'Tamil',
    level: 'Intermediate',
    budget: '₹1.8 / audio minute',
    posted: 'Posted 4 days ago',
    status: 'Open',
    search: 'transcription tamil speech audio call centre',
  },
  {
    id: 'medical-anno',
    title: 'Label clinical notes for triage',
    category: 'Annotation',
    blurb: 'Mark urgency, symptom and specialty in de-identified notes against a written rubric.',
    skills: ['Annotation', 'Healthcare', 'English'],
    language: 'English',
    level: 'Advanced',
    budget: '₹6,500 / 500 rows',
    posted: 'Posted 6 days ago',
    status: 'Shortlisted',
    search: 'annotation medical clinical healthcare triage notes english',
  },
  {
    id: 'rlhf-pairs',
    title: 'Rank answer pairs on helpfulness',
    category: 'Evaluation',
    blurb: 'Compare two model answers and rank them on accuracy, tone and whether they answer the question.',
    skills: ['RLHF', 'Ranking', 'English'],
    language: 'English',
    level: 'Beginner',
    budget: '₹0.9 / comparison',
    posted: 'Posted 1 day ago',
    status: 'Open',
    search: 'rlhf ranking preference pairs helpfulness english evaluation',
  },
  {
    id: 'bengali-localise',
    title: 'Localise a banking assistant into Bengali',
    category: 'Multilingual',
    blurb: 'Translate and native-review 260 strings, keeping the tone a bank would use with its customers.',
    skills: ['Translation', 'Bengali', 'Finance'],
    language: 'Bengali',
    level: 'Intermediate',
    budget: '₹4,200 / 260 strings',
    posted: 'Posted 3 days ago',
    status: 'Open',
    search: 'multilingual localisation translation bengali banking finance',
  },
  {
    id: 'marathi-prompts',
    title: 'Write prompt sets for a Marathi assistant',
    category: 'Prompting',
    blurb: 'Turn ten product tasks into tested prompt sets, with the variations that make each one reliable.',
    skills: ['Prompting', 'Marathi', 'Writing'],
    language: 'Marathi',
    level: 'Intermediate',
    budget: '₹7,800 / set',
    posted: 'Posted 5 days ago',
    status: 'Open',
    search: 'prompting prompt engineering marathi writing assistant',
  },
  {
    id: 'image-safety',
    title: 'Spot unsafe content in image captions',
    category: 'Annotation',
    blurb: 'Flag captions that misdescribe an image, and mark the ones that would be unsafe to publish.',
    skills: ['Annotation', 'Safety', 'Vision'],
    language: 'English',
    level: 'Beginner',
    budget: '₹0.6 / caption',
    posted: 'Posted today',
    status: 'Open',
    search: 'annotation image captions vision safety content moderation english',
  },
  {
    id: 'hindi-verification',
    title: 'Verify Hindi question-answer facts',
    category: 'Evaluation',
    blurb: 'Check each answer against the source passage and mark it supported, partial or unsupported.',
    skills: ['Evaluation', 'Hindi', 'Research'],
    language: 'Hindi',
    level: 'Intermediate',
    budget: '₹3,400 / 400 items',
    posted: 'Posted 9 days ago',
    status: 'Submitted',
    search: 'evaluation fact verification hindi research groundedness',
  },
  {
    id: 'audio-cleanup',
    title: 'Label accents in English audio',
    category: 'Transcription',
    blurb: 'Tag recordings by accent and quality, then transcribe the ten minutes that need a second pass.',
    skills: ['Transcription', 'Audio', 'English'],
    language: 'English',
    level: 'Beginner',
    budget: '₹1.2 / clip',
    posted: 'Posted 2 days ago',
    status: 'Open',
    search: 'transcription accents audio labels english',
  },
  {
    id: 'telugu-search',
    title: 'Judge search results in Telugu',
    category: 'Evaluation',
    blurb: 'Rank ten results per query on whether they answer the question in the user’s own language.',
    skills: ['Evaluation', 'Telugu', 'Search'],
    language: 'Telugu',
    level: 'Intermediate',
    budget: '₹2,600 / 300 queries',
    posted: 'Posted 7 days ago',
    status: 'Open',
    search: 'evaluation search relevance telugu ranking',
  },
]
