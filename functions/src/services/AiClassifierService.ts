import { AiJobCategory, AI_JOB_CATEGORIES } from '../types'

export class AiClassifierService {
  /**
   * Classify job title & description into one of the 12 AI Job Categories.
   * Uses weighted domain rule scoring with support for Genkit/LLM integration.
   * Strict constraint: Never invent details, compensation, or eligibility.
   */
  static classify(title: string, description: string = '', hint?: string): {
    category: AiJobCategory
    confidence: number
  } {
    const text = `${title} ${description} ${hint || ''}`.toLowerCase()

    if (hint && AI_JOB_CATEGORIES.includes(hint as AiJobCategory)) {
      return { category: hint as AiJobCategory, confidence: 0.95 }
    }

    const scores: Record<AiJobCategory, number> = {
      'AI Coding Evaluation': 0,
      'Image Labelling': 0,
      'Video Annotation': 0,
      'Audio Transcription': 0,
      'Voice Recording': 0,
      'AI Response Evaluation': 0,
      'Data Annotation': 0,
      'Data Collection': 0,
      'Translation': 0,
      'Language Evaluation': 0,
      'Text Classification': 0,
      'AI Training': 0,
    }

    // AI Coding Evaluation
    if (/(code|coding|python|javascript|typescript|software engineer|algorithm|leetcode|debugger)/i.test(text)) {
      scores['AI Coding Evaluation'] += 4
    }

    // Video Annotation
    if (/(video annotation|bounding box video|video segmentation|temporal label)/i.test(text)) {
      scores['Video Annotation'] += 5
    }

    // Image Labelling
    if (/(image label|bounding box|polygon|computer vision|image annotation|yolo|segmentation)/i.test(text)) {
      scores['Image Labelling'] += 4
    }

    // Audio Transcription
    if (/(transcribe|transcription|speech-to-text|audio verbatim|timestamp audio)/i.test(text)) {
      scores['Audio Transcription'] += 5
    }

    // Voice Recording
    if (/(voice record|speech data|read aloud|voice prompt|audio collection)/i.test(text)) {
      scores['Voice Recording'] += 4
    }

    // AI Response Evaluation
    if (/(redteam|red-team|prompt eval|rlhf|sft|model output|hallucination|safety review|chat evaluation|factuality)/i.test(text)) {
      scores['AI Response Evaluation'] += 5
    }

    // Translation
    if (/(translat|localize|localization|source text to target|subtitling)/i.test(text)) {
      scores['Translation'] += 4
    }

    // Language Evaluation
    if (/(linguist|grammar|fluency|language expert|multilingual assessor|dialect)/i.test(text)) {
      scores['Language Evaluation'] += 4
    }

    // Text Classification
    if (/(sentiment|intent label|categorize text|taxonomy|topic classification)/i.test(text)) {
      scores['Text Classification'] += 4
    }

    // Data Annotation
    if (/(annotat|label|curat|tagging|metadata|nlp annotator)/i.test(text)) {
      scores['Data Annotation'] += 3
    }

    // Data Collection
    if (/(collector|data gathering|crowdsource dataset|survey collection)/i.test(text)) {
      scores['Data Collection'] += 3
    }

    // General AI Training default
    scores['AI Training'] += 1

    let highestCat: AiJobCategory = 'AI Training'
    let maxScore = 0

    for (const [cat, score] of Object.entries(scores)) {
      if (score > maxScore) {
        maxScore = score
        highestCat = cat as AiJobCategory
      }
    }

    const confidence = Math.min(0.95, 0.4 + maxScore * 0.12)
    return { category: highestCat, confidence }
  }
}
