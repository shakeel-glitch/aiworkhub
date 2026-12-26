/**
 * WorkHub Career Digital Twin & What-If Simulation Engine
 *
 * Simulates career pathways, skill acquisition trajectories, and role accessibility
 * based on verified candidate dossier credentials and Knowledge Graph relationships.
 */

import { globalKnowledgeGraph } from './knowledgeGraph'
import type { CareerTwinSimulation, ParsedResumeDossier } from './types'

export interface TwinSimulationRequest {
  candidateId: string
  candidateName: string
  currentRole: string
  dossier: ParsedResumeDossier
  addedSkills: string[]
  addedCertifications: string[]
  targetRole?: string
}

export function simulateCareerScenario(req: TwinSimulationRequest): CareerTwinSimulation {
  const currentSkills = req.dossier.extractedSkills.map((s) => s.name)
  const combinedSkills = Array.from(new Set([...currentSkills, ...req.addedSkills]))

  // Compute inferred proficiencies
  const inferredProficiencies: Record<string, number> = {}
  for (const s of currentSkills) {
    inferredProficiencies[s] = 85
  }
  for (const s of req.addedSkills) {
    inferredProficiencies[s] = 70 // newly acquired skill baseline
  }

  // Knowledge Graph pathway traversal
  const target = req.targetRole || 'AI Safety & Red-Teaming Auditor'
  const pathway = globalKnowledgeGraph.simulateCareerPathway(req.currentRole, target)

  // Calculate projected accessible jobs expansion
  const baseJobCount = 35
  const addedSkillMultiplier = req.addedSkills.length * 12
  const certMultiplier = req.addedCertifications.length * 20
  const projectedAccessibleJobsCount = baseJobCount + addedSkillMultiplier + certMultiplier

  // Readiness Delta
  const readinessDeltaPercent = Math.min(
    45,
    Math.round(req.addedSkills.length * 15 + req.addedCertifications.length * 20)
  )

  const unlockedRoleTitles = [
    'Senior AI Response Evaluator',
    'RLHF Alignment Specialist',
    'AI Safety & Red-Teaming Specialist',
    'Multilingual Benchmark Auditor',
  ]

  const recommendedPathSteps = [
    `Current Baseline: ${req.currentRole} (${currentSkills.length} verified competencies).`,
    req.addedSkills.length > 0
      ? `Acquired ${req.addedSkills.join(', ')}: Unlocks high-complexity LLM alignment batches.`
      : 'Select skills to simulate upward career mobility.',
    req.addedCertifications.length > 0
      ? `Earned ${req.addedCertifications.join(', ')}: Verified credential prioritized by enterprise recruiters.`
      : 'Complete Academy certification courses for verifiable credibility.',
    `Target Role Horizon: ${target} (Traversal: ${pathway.steps.join(' -> ')}). Total Stack: ${combinedSkills.length} competencies.`,
    `Projected market band: ₹850 - ₹1,400 / hr (Reflects market benchmark averages; not a guaranteed rate).`,
  ]

  return {
    candidateId: req.candidateId,
    candidateName: req.candidateName,
    currentRole: req.currentRole,
    currentSkills,
    inferredProficiencies,
    simulatedScenario: {
      addedSkills: req.addedSkills,
      addedCertifications: req.addedCertifications,
    },
    projectedAccessibleJobsCount,
    unlockedRoleTitles: unlockedRoleTitles.slice(0, 2 + req.addedSkills.length),
    readinessDeltaPercent,
    projectedMarketSalary: '₹750 - ₹1,200 / hr (Reflects market benchmark averages; not a guaranteed rate)',
    recommendedPathSteps,
    simulatedAt: new Date().toISOString(),
  }
}
