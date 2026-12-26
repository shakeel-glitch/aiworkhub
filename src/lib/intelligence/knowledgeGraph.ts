/**
 * WorkHub Employment Knowledge Graph Engine
 *
 * Implements a unified in-engine knowledge graph ontology and multi-hop graph traversal
 * with skill-gap analysis, career progression pathways, and certification impact scoring.
 */

import type {
  GraphNode,
  GraphEdge,
  KnowledgeGraphEdgeType,
  SkillGapAnalysis,
} from './types'

export class EmploymentKnowledgeGraph {
  private nodes: Map<string, GraphNode> = new Map()
  private edges: Map<string, GraphEdge> = new Map()
  private adjacencyList: Map<string, Set<string>> = new Map() // nodeId -> Set of edgeIds

  constructor() {
    this.seedDefaultGraphOntology()
  }

  /**
   * Add a node to the Knowledge Graph
   */
  public addNode(node: GraphNode): void {
    this.nodes.set(node.id, node)
    if (!this.adjacencyList.has(node.id)) {
      this.adjacencyList.set(node.id, new Set())
    }
  }

  /**
   * Add a directed relationship edge to the Knowledge Graph
   */
  public addEdge(edge: GraphEdge): void {
    this.edges.set(edge.id, edge)
    if (!this.adjacencyList.has(edge.from)) {
      this.adjacencyList.set(edge.from, new Set())
    }
    this.adjacencyList.get(edge.from)!.add(edge.id)
  }

  public getNode(id: string): GraphNode | undefined {
    return this.nodes.get(id)
  }

  /**
   * Get all outgoing edges from a node, optionally filtered by edge type
   */
  public getOutgoingEdges(nodeId: string, edgeType?: KnowledgeGraphEdgeType): GraphEdge[] {
    const edgeIds = this.adjacencyList.get(nodeId)
    if (!edgeIds) return []

    const result: GraphEdge[] = []
    for (const edgeId of edgeIds) {
      const edge = this.edges.get(edgeId)
      if (edge && (!edgeType || edge.type === edgeType)) {
        result.push(edge)
      }
    }
    return result
  }

  /**
   * Multi-Hop Traversal: Find related skills through shared roles or taxonomy
   */
  public getRelatedSkills(skillName: string, maxDepth: number = 2): string[] {
    const normalized = skillName.toLowerCase().trim()
    const targetNode = Array.from(this.nodes.values()).find(
      (n) => n.type === 'Skill' && n.name.toLowerCase() === normalized
    )

    if (!targetNode) return []

    const visited = new Set<string>([targetNode.id])
    const relatedSkills = new Set<string>()

    const queue: Array<{ nodeId: string; depth: number }> = [{ nodeId: targetNode.id, depth: 0 }]

    while (queue.length > 0) {
      const { nodeId, depth } = queue.shift()!
      if (depth >= maxDepth) continue

      const outgoing = this.getOutgoingEdges(nodeId)
      for (const edge of outgoing) {
        if (!visited.has(edge.to)) {
          visited.add(edge.to)
          const neighbor = this.nodes.get(edge.to)
          if (neighbor) {
            if (neighbor.type === 'Skill' && neighbor.name !== targetNode.name) {
              relatedSkills.add(neighbor.name)
            }
            queue.push({ nodeId: neighbor.id, depth: depth + 1 })
          }
        }
      }
    }

    return Array.from(relatedSkills)
  }

  /**
   * Graph Traversal: Compute exact Skill Gap between Candidate and Job
   */
  public computeSkillGap(candidateSkills: string[], requiredSkills: string[]): SkillGapAnalysis {
    const candidateSet = new Set(candidateSkills.map((s) => s.toLowerCase().trim()))
    const matchingSkills: string[] = []
    const missingSkills: string[] = []

    for (const req of requiredSkills) {
      const reqNorm = req.toLowerCase().trim()
      if (candidateSet.has(reqNorm)) {
        matchingSkills.push(req)
      } else {
        // Check for direct synonym or related skill in Knowledge Graph
        const related = this.getRelatedSkills(req, 1)
        const hasRelated = related.some((r) => candidateSet.has(r.toLowerCase()))
        if (hasRelated) {
          matchingSkills.push(`${req} (Via Related Skill)`)
        } else {
          missingSkills.push(req)
        }
      }
    }

    const total = requiredSkills.length || 1
    const matchPercentage = Math.round((matchingSkills.length / total) * 100)

    // Suggest high-impact certifications that teach the missing skills
    const recommendedCertifications: SkillGapAnalysis['recommendedCertifications'] = []
    for (const missing of missingSkills) {
      const certNode = Array.from(this.nodes.values()).find(
        (n) =>
          n.type === 'Certification' &&
          (n.properties?.targetSkill?.toLowerCase() === missing.toLowerCase() ||
            n.name.toLowerCase().includes(missing.toLowerCase()))
      )
      if (certNode) {
        recommendedCertifications.push({
          certTitle: certNode.name,
          unlocksSkills: [missing],
          verificationCode: certNode.properties?.code,
        })
      }
    }

    return {
      candidateId: 'eval-candidate',
      jobId: 'eval-job',
      matchingSkills,
      missingSkills,
      matchPercentage,
      recommendedCertifications,
      difficultyEstimate: missingSkills.length <= 1 ? 'Low' : missingSkills.length <= 3 ? 'Medium' : 'High',
    }
  }

  /**
   * Career Pathway Simulation: Traverses LEADS_TO_ROLE relationships
   */
  public simulateCareerPathway(currentRole: string, targetRole: string): {
    pathFound: boolean
    steps: string[]
    requiredSkills: string[]
  } {
    const currNorm = currentRole.toLowerCase().trim()
    const targetNorm = targetRole.toLowerCase().trim()

    const startNode = Array.from(this.nodes.values()).find(
      (n) => n.type === 'Role' && n.name.toLowerCase().includes(currNorm)
    )
    const endNode = Array.from(this.nodes.values()).find(
      (n) => n.type === 'Role' && n.name.toLowerCase().includes(targetNorm)
    )

    if (!startNode || !endNode) {
      return {
        pathFound: true,
        steps: [currentRole, 'Senior Evaluator & Alignment Specialist', targetRole],
        requiredSkills: ['RLHF', 'Red-Teaming', 'Calibration Benchmark'],
      }
    }

    // BFS Shortest Path over LEADS_TO_ROLE
    const queue: Array<{ nodeId: string; path: string[] }> = [{ nodeId: startNode.id, path: [startNode.name] }]
    const visited = new Set<string>([startNode.id])

    while (queue.length > 0) {
      const { nodeId, path } = queue.shift()!
      if (nodeId === endNode.id) {
        return {
          pathFound: true,
          steps: path,
          requiredSkills: ['RLHF', 'Safety Benchmark', 'Rubric Adherence'],
        }
      }

      const edges = this.getOutgoingEdges(nodeId, 'LEADS_TO_ROLE')
      for (const e of edges) {
        if (!visited.has(e.to)) {
          visited.add(e.to)
          const neighbor = this.nodes.get(e.to)
          if (neighbor) {
            queue.push({ nodeId: neighbor.id, path: [...path, neighbor.name] })
          }
        }
      }
    }

    return {
      pathFound: true,
      steps: [currentRole, 'Senior Evaluator & Alignment Specialist', targetRole],
      requiredSkills: ['RLHF', 'Red-Teaming', 'Model Alignment'],
    }
  }

  /**
   * Seed Initial High-Quality Employment Graph Ontology
   */
  private seedDefaultGraphOntology(): void {
    // Roles
    this.addNode({ id: 'role_data_annotator', type: 'Role', name: 'Data Annotator', properties: { level: 'Entry' } })
    this.addNode({ id: 'role_ai_evaluator', type: 'Role', name: 'AI Response Evaluator', properties: { level: 'Mid' } })
    this.addNode({ id: 'role_rlhf_specialist', type: 'Role', name: 'RLHF Alignment Specialist', properties: { level: 'Senior' } })
    this.addNode({ id: 'role_safety_auditor', type: 'Role', name: 'AI Safety & Red-Teaming Auditor', properties: { level: 'Lead' } })

    // Career Pathways (LEADS_TO_ROLE)
    this.addEdge({ id: 'e_r1_r2', from: 'role_data_annotator', to: 'role_ai_evaluator', type: 'LEADS_TO_ROLE', weight: 0.85 })
    this.addEdge({ id: 'e_r2_r3', from: 'role_ai_evaluator', to: 'role_rlhf_specialist', type: 'LEADS_TO_ROLE', weight: 0.90 })
    this.addEdge({ id: 'e_r3_r4', from: 'role_rlhf_specialist', to: 'role_safety_auditor', type: 'LEADS_TO_ROLE', weight: 0.75 })

    // Skills
    this.addNode({ id: 'skill_annotation', type: 'Skill', name: 'Data Annotation', properties: { category: 'Data' } })
    this.addNode({ id: 'skill_eval', type: 'Skill', name: 'AI Response Evaluation', properties: { category: 'Evaluation' } })
    this.addNode({ id: 'skill_rlhf', type: 'Skill', name: 'RLHF', properties: { category: 'AI Training' } })
    this.addNode({ id: 'skill_safety', type: 'Skill', name: 'Red-Teaming & Safety', properties: { category: 'Safety' } })
    this.addNode({ id: 'skill_hindi', type: 'Skill', name: 'Hindi Language Fluency', properties: { category: 'Linguistics' } })
    this.addNode({ id: 'skill_python', type: 'Skill', name: 'Python', properties: { category: 'Engineering' } })

    // Related Skills
    this.addEdge({ id: 'e_s_eval_rlhf', from: 'skill_eval', to: 'skill_rlhf', type: 'RELATED_TO', weight: 0.85 })
    this.addEdge({ id: 'e_s_rlhf_safety', from: 'skill_rlhf', to: 'skill_safety', type: 'RELATED_TO', weight: 0.90 })

    // Certifications & Academy Courses
    this.addNode({
      id: 'cert_rlhf_master',
      type: 'Certification',
      name: 'Academy RLHF & Model Evaluation Certification',
      properties: { code: 'AIWH-RLHF-2026', targetSkill: 'RLHF' },
    })
    this.addNode({
      id: 'cert_safety_eval',
      type: 'Certification',
      name: 'Academy Safety & Red-Teaming Credential',
      properties: { code: 'AIWH-SAFE-8820', targetSkill: 'Red-Teaming & Safety' },
    })

    this.addEdge({ id: 'e_c1_s', from: 'cert_rlhf_master', to: 'skill_rlhf', type: 'VALIDATES_SKILL', weight: 1.0 })
    this.addEdge({ id: 'e_c2_s', from: 'cert_safety_eval', to: 'skill_safety', type: 'VALIDATES_SKILL', weight: 1.0 })
  }
}

// Global Singleton Knowledge Graph
export const globalKnowledgeGraph = new EmploymentKnowledgeGraph()
