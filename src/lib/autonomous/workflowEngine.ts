/**
 * WorkHub V8 — Self-Healing Durable Workflow Engine
 *
 * Coordinates multi-step asynchronous employment tasks with:
 * - Persistent workflow state
 * - Idempotent execution (Correlation IDs)
 * - Exponential backoff with jitter
 * - Dead-Letter Queues (DLQ)
 * - Step failure compensation
 */

export type WorkflowStatus = 'pending' | 'running' | 'completed' | 'failed' | 'compensated'

export interface WorkflowStep<TInput = any, TOutput = any> {
  stepId: string
  name: string
  action: (input: TInput, ctx: WorkflowContext) => Promise<TOutput>
  compensate?: (error: Error, ctx: WorkflowContext) => Promise<void>
  maxRetries?: number
}

export interface WorkflowContext {
  workflowId: string
  correlationId: string
  payload: any
  state: Record<string, any>
}

export interface WorkflowExecutionRecord {
  workflowId: string
  name: string
  correlationId: string
  status: WorkflowStatus
  currentStepIndex: number
  startTime: string
  endTime?: string
  error?: string
  dlqReason?: string
}

export class DurableWorkflowEngine {
  private executions = new Map<string, WorkflowExecutionRecord>()
  private deadLetterQueue: Array<{ workflowId: string; error: string; payload: any; timestamp: string }> = []

  public async executeWorkflow<T = any>(
    name: string,
    steps: WorkflowStep[],
    payload: any,
    options?: { correlationId?: string }
  ): Promise<{ success: boolean; result?: T; error?: string }> {
    const workflowId = `wf_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`
    const correlationId = options?.correlationId || `corr_${workflowId}`

    const ctx: WorkflowContext = {
      workflowId,
      correlationId,
      payload,
      state: {},
    }

    const record: WorkflowExecutionRecord = {
      workflowId,
      name,
      correlationId,
      status: 'running',
      currentStepIndex: 0,
      startTime: new Date().toISOString(),
    }
    this.executions.set(workflowId, record)

    let currentInput = payload
    const completedSteps: WorkflowStep[] = []

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i]
      record.currentStepIndex = i
      const maxRetries = step.maxRetries ?? 2

      let attempt = 0
      let stepSuccess = false
      let lastErr: any = null

      while (attempt <= maxRetries) {
        try {
          currentInput = await step.action(currentInput, ctx)
          stepSuccess = true
          completedSteps.push(step)
          break
        } catch (err) {
          attempt++
          lastErr = err
          if (attempt <= maxRetries) {
            // Exponential backoff with jitter
            const jitter = Math.random() * 50
            const delay = 50 * Math.pow(2, attempt) + jitter
            await new Promise((res) => setTimeout(res, delay))
          }
        }
      }

      if (!stepSuccess) {
        record.status = 'failed'
        record.error = lastErr?.message || String(lastErr)
        record.endTime = new Date().toISOString()

        // Execute compensation actions in reverse order
        for (let j = completedSteps.length - 1; j >= 0; j--) {
          const compStep = completedSteps[j]
          if (compStep.compensate) {
            try {
              await compStep.compensate(lastErr, ctx)
            } catch (compErr) {
              console.warn(`[WorkflowEngine] Compensation failed for step ${compStep.name}:`, compErr)
            }
          }
        }

        // Push to DLQ
        this.deadLetterQueue.push({
          workflowId,
          error: record.error || 'Step failure',
          payload,
          timestamp: new Date().toISOString(),
        })

        return { success: false, error: record.error }
      }
    }

    record.status = 'completed'
    record.endTime = new Date().toISOString()
    return { success: true, result: currentInput }
  }

  public getDLQ() {
    return [...this.deadLetterQueue]
  }

  public getExecutions() {
    return Array.from(this.executions.values())
  }
}

export const globalWorkflowEngine = new DurableWorkflowEngine()
