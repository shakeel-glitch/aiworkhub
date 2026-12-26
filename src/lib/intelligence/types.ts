/**
 * WorkHub Autonomous Employment Intelligence Engine — Core Types & Schemas
 */

export interface ExtractedSkill {
  name: string
  category: string
  confidence: number // 0.0 - 1.0
  evidenceSentence: string
  yearsExperience?: number
  isVerified?: boolean
}

export interface ExtractedWorkExperience {
  company: string
  title: string
  startDate?: string
  endDate?: string
  isCurrent?: boolean
  descriptionSnippet: string
  skillsUsed: string[]
}

export interface ExtractedEducation {
  institution: string
  degree: string
  field?: string
  graduationYear?: number
}

export interface ParsedResumeDossier {
  documentId: string
  rawTextLength: number
  candidateName: string
  candidateEmail?: string
  candidatePhone?: string
  summary: string
  extractedSkills: ExtractedSkill[]
  workHistory: ExtractedWorkExperience[]
  education: ExtractedEducation[]
  certificationsFound: string[]
  inferredSeniority: 'Entry' | 'Mid' | 'Senior' | 'Staff' | 'Lead'
  extractionConfidence: number // 0.0 - 1.0
  parsedAt: string
}

export interface VectorDocument {
  id: string
  text: string
  embedding: number[]
  metadata: {
    type: 'candidate_resume' | 'job_requisition' | 'rubric' | 'course'
    sourceId: string
    title?: string
    company?: string
    skills?: string[]
    language?: string
    tenantId?: string
    timestamp: number
  }
}

export interface VectorSearchResult {
  id: string
  score: number // Cosine similarity 0.0 - 1.0
  document: VectorDocument
}

export type KnowledgeGraphNodeType =
  | 'Candidate'
  | 'Job'
  | 'Skill'
  | 'Role'
  | 'Company'
  | 'Certification'
  | 'Course'

export type KnowledgeGraphEdgeType =
  | 'HAS_SKILL'
  | 'REQUIRES_SKILL'
  | 'VALIDATES_SKILL'
  | 'LEADS_TO_ROLE'
  | 'WORKED_AT'
  | 'OFFERS_JOB'
  | 'TEACHES_SKILL'
  | 'RELATED_TO'

export interface GraphNode {
  id: string
  type: KnowledgeGraphNodeType
  name: string
  properties: Record<string, any>
}

export interface GraphEdge {
  id: string
  from: string
  to: string
  type: KnowledgeGraphEdgeType
  weight: number
  properties?: Record<string, any>
}

export interface SkillGapAnalysis {
  candidateId: string
  jobId: string
  matchingSkills: string[]
  missingSkills: string[]
  matchPercentage: number
  recommendedCertifications: Array<{
    certTitle: string
    unlocksSkills: string[]
    verificationCode?: string
  }>
  difficultyEstimate: 'Low' | 'Medium' | 'High'
}

export interface MatchExplanation {
  candidateId: string
  jobId: string
  jobTitle: string
  company: string
  overallMatchScore: number // 0 - 100
  eligibilityPassed: boolean
  eligibilityNotes: string[]
  semanticSimilarityScore: number // 0 - 100
  lexicalSkillScore: number // 0 - 100
  graphAffinityScore: number // 0 - 100
  matchingSkills: string[]
  missingSkills: string[]
  evidenceQuotes: string[]
  recruiterRecommendation: 'Highly Recommended' | 'Good Match' | 'Potential Match' | 'Not Qualified'
  recommendedNextActions: string[]
  evaluatedAt: string
}

export interface CareerTwinSimulation {
  candidateId: string
  candidateName: string
  currentRole: string
  currentSkills: string[]
  inferredProficiencies: Record<string, number>
  simulatedScenario: {
    addedSkills: string[]
    addedCertifications: string[]
  }
  projectedAccessibleJobsCount: number
  unlockedRoleTitles: string[]
  readinessDeltaPercent: number
  projectedMarketSalary: string
  recommendedPathSteps: string[]
  simulatedAt: string
}
