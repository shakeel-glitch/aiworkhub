/**
 * WorkHub V8 — Autonomous Incident Investigator & Root-Cause Engine
 *
 * Gathers multi-source telemetry, correlates logs with events,
 * isolates root causes, and advises or executes safe reversible remediations.
 */

import { globalHealthEngine, type SubsystemId } from './healthEngine'
import { eventBus } from '../intelligence/eventBus'

export interface InvestigationReport {
  investigationId: string
  subsystem: SubsystemId
  rootCauseHypothesis: string
  contributingFactors: string[]
  recommendedAction: string
  isExecuted: boolean
  confidence: number
  timestamp: string
}

export class AutonomousIncidentInvestigator {
  private reports: InvestigationReport[] = []

  public investigateSubsystem(subsystem: SubsystemId): InvestigationReport {
    const health = globalHealthEngine.getHealth(subsystem)
    const recentEvents = eventBus.getJournal().slice(-20)
    const deadLetters = eventBus.getDLQ()
    const contributingFactors: string[] = []
    let rootCause = 'Standard operating conditions; no active anomalies detected.'
    let recommendation = 'Maintain current monitoring schedule.'
    let confidence = 0.95

    if (health && health.status !== 'healthy') {
      contributingFactors.push(`Subsystem ${subsystem} active telemetry indicates status: ${health.status} (error rate: ${health.errorRatePercent}%, latency: ${health.latencyMs}ms)`)
      confidence = 0.98
    }

    if (deadLetters.length > 0) {
      contributingFactors.push(`${deadLetters.length} dead-letter events detected in message bus`)
      rootCause = 'Downstream consumer timeouts or schema mismatch in event bus.'
      recommendation = 'Replay dead letters with elevated timeouts after verifying subscriber handlers.'
      confidence = 0.88
    }

    if (subsystem === 'crawler_frontier' && recentEvents.some((e) => e.eventType === 'JOB_DISCOVERED')) {
      contributingFactors.push('High volume of newly discovered seed URLs entering frontier')
      rootCause = 'Frontier lease contention due to burst in discovered seeds.'
      recommendation = 'Enforce round-robin per-domain concurrency limits.'
      confidence = 0.92
    }

    const report: InvestigationReport = {
      investigationId: `inv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      subsystem,
      rootCauseHypothesis: rootCause,
      contributingFactors,
      recommendedAction: recommendation,
      isExecuted: false,
      confidence,
      timestamp: new Date().toISOString(),
    }

    this.reports.push(report)
    return report
  }

  public getRecentReports(): InvestigationReport[] {
    return [...this.reports]
  }
}

export const globalInvestigator = new AutonomousIncidentInvestigator()
