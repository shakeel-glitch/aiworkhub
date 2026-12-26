/**
 * WorkHub V7 — Web Graph Engine
 *
 * Implements a directed graph representing the employment discovery topology:
 * DOMAIN -> WEBSITE -> CAREER PAGE -> JOB LISTING -> REQUISITION -> APPLICATION URL
 *
 * Provides authority scoring (simplified PageRank / HITS), path traversal,
 * and topology metrics for internet-wide employment discovery.
 */

export type WebGraphNodeType =
  | 'domain'
  | 'website'
  | 'career_page'
  | 'job_listing'
  | 'requisition'
  | 'application_url'

export type WebGraphEdgeType =
  | 'LINKS_TO'
  | 'HOSTS'
  | 'REDIRECTS_TO'
  | 'SUBDOMAIN_OF'
  | 'APPLIES_VIA'

export interface WebGraphNode {
  id: string
  type: WebGraphNodeType
  url: string
  domain: string
  title?: string
  metadata?: Record<string, any>
  inDegree: number
  outDegree: number
  authorityScore: number
  discoveredAt: string
  lastCrawledAt?: string
}

export interface WebGraphEdge {
  id: string
  sourceId: string
  targetId: string
  edgeType: WebGraphEdgeType
  anchorText?: string
  weight: number
  discoveredAt: string
}

export interface WebGraphStats {
  totalNodes: number
  totalEdges: number
  domainCount: number
  careerPageCount: number
  jobListingCount: number
  requisitionCount: number
  applicationUrlCount: number
  density: number
}

export class WebGraphEngine {
  private nodes = new Map<string, WebGraphNode>()
  private edges = new Map<string, WebGraphEdge>()
  private adjacencyList = new Map<string, Set<string>>() // sourceId -> targetIds
  private reverseAdjacency = new Map<string, Set<string>>() // targetId -> sourceIds

  public addNode(
    id: string,
    type: WebGraphNodeType,
    url: string,
    domain: string,
    title?: string,
    metadata?: Record<string, any>
  ): WebGraphNode {
    const existing = this.nodes.get(id)
    if (existing) {
      if (title && !existing.title) existing.title = title
      if (metadata) existing.metadata = { ...(existing.metadata || {}), ...metadata }
      return existing
    }

    const node: WebGraphNode = {
      id,
      type,
      url,
      domain: domain.toLowerCase(),
      title,
      metadata,
      inDegree: 0,
      outDegree: 0,
      authorityScore: 1.0,
      discoveredAt: new Date().toISOString(),
    }

    this.nodes.set(id, node)
    this.adjacencyList.set(id, new Set())
    this.reverseAdjacency.set(id, new Set())
    return node
  }

  public addEdge(
    sourceId: string,
    targetId: string,
    edgeType: WebGraphEdgeType = 'LINKS_TO',
    anchorText?: string,
    weight: number = 1.0
  ): WebGraphEdge | null {
    if (!this.nodes.has(sourceId) || !this.nodes.has(targetId)) {
      return null
    }

    const edgeId = `${sourceId}->${targetId}::${edgeType}`
    if (this.edges.has(edgeId)) {
      return this.edges.get(edgeId)!
    }

    const edge: WebGraphEdge = {
      id: edgeId,
      sourceId,
      targetId,
      edgeType,
      anchorText,
      weight,
      discoveredAt: new Date().toISOString(),
    }

    this.edges.set(edgeId, edge)
    this.adjacencyList.get(sourceId)!.add(targetId)
    this.reverseAdjacency.get(targetId)!.add(sourceId)

    // Update degrees
    this.nodes.get(sourceId)!.outDegree++
    this.nodes.get(targetId)!.inDegree++

    return edge
  }

  public getNode(id: string): WebGraphNode | undefined {
    return this.nodes.get(id)
  }

  public getOutboundNeighbors(nodeId: string): WebGraphNode[] {
    const targets = this.adjacencyList.get(nodeId)
    if (!targets) return []
    return Array.from(targets)
      .map((id) => this.nodes.get(id))
      .filter((n): n is WebGraphNode => !!n)
  }

  public getInboundNeighbors(nodeId: string): WebGraphNode[] {
    const sources = this.reverseAdjacency.get(nodeId)
    if (!sources) return []
    return Array.from(sources)
      .map((id) => this.nodes.get(id))
      .filter((n): n is WebGraphNode => !!n)
  }

  /**
   * Traces the employment discovery pipeline from a root domain to its direct application URLs.
   */
  public findCareerPath(domainId: string): Array<{ node: WebGraphNode; edgeType?: WebGraphEdgeType }> {
    const path: Array<{ node: WebGraphNode; edgeType?: WebGraphEdgeType }> = []
    const visited = new Set<string>()

    const dfs = (currId: string): boolean => {
      visited.add(currId)
      const currNode = this.nodes.get(currId)
      if (!currNode) return false

      path.push({ node: currNode })

      if (currNode.type === 'application_url' || currNode.type === 'requisition') {
        return true
      }

      const targets = this.adjacencyList.get(currId) || new Set()
      for (const targetId of targets) {
        if (!visited.has(targetId)) {
          if (dfs(targetId)) return true
        }
      }

      path.pop()
      return false
    }

    dfs(domainId)
    return path
  }

  /**
   * Computes normalized authority scores using Power Iteration (Simplified PageRank).
   */
  public computeAuthorityScores(iterations: number = 10, dampingFactor: number = 0.85) {
    const n = this.nodes.size
    if (n === 0) return

    const initialScore = 1.0 / n
    this.nodes.forEach((node) => (node.authorityScore = initialScore))

    for (let iter = 0; iter < iterations; iter++) {
      const nextScores = new Map<string, number>()

      for (const [nodeId] of this.nodes) {
        let incomingSum = 0
        const inSources = this.reverseAdjacency.get(nodeId) || new Set()

        for (const sourceId of inSources) {
          const sourceNode = this.nodes.get(sourceId)
          if (sourceNode && sourceNode.outDegree > 0) {
            incomingSum += sourceNode.authorityScore / sourceNode.outDegree
          }
        }

        const score = (1 - dampingFactor) / n + dampingFactor * incomingSum
        nextScores.set(nodeId, score)
      }

      for (const [nodeId, score] of nextScores) {
        const node = this.nodes.get(nodeId)
        if (node) node.authorityScore = score
      }
    }
  }

  public getStats(): WebGraphStats {
    let domainCount = 0
    let careerPageCount = 0
    let jobListingCount = 0
    let requisitionCount = 0
    let applicationUrlCount = 0

    for (const node of this.nodes.values()) {
      if (node.type === 'domain') domainCount++
      else if (node.type === 'career_page') careerPageCount++
      else if (node.type === 'job_listing') jobListingCount++
      else if (node.type === 'requisition') requisitionCount++
      else if (node.type === 'application_url') applicationUrlCount++
    }

    const n = this.nodes.size
    const maxEdges = n > 1 ? n * (n - 1) : 1
    const density = n > 1 ? this.edges.size / maxEdges : 0

    return {
      totalNodes: n,
      totalEdges: this.edges.size,
      domainCount,
      careerPageCount,
      jobListingCount,
      requisitionCount,
      applicationUrlCount,
      density: Math.round(density * 10000) / 10000,
    }
  }

  public clear() {
    this.nodes.clear()
    this.edges.clear()
    this.adjacencyList.clear()
    this.reverseAdjacency.clear()
  }
}

export const globalWebGraph = new WebGraphEngine()
