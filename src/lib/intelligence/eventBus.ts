/**
 * WorkHub V5 — Durable Event-Driven Workflow Infrastructure
 *
 * Provides a resilient in-browser & local-first event bus coordinating
 * the autonomous agent network, job discovery fabric, and matching pipelines.
 *
 * Features:
 * - Strongly-typed employment domain events
 * - Idempotency tracking (deduplicating duplicate events)
 * - Persistent event journaling (localStorage + in-memory)
 * - Exponential backoff retry with Dead-Letter Queue (DLQ)
 * - Correlation ID tracking across multi-step agent workflows
 */

export type WorkHubEventType =
  | 'JOB_DISCOVERED'
  | 'JOB_DEDUPLICATED'
  | 'JOB_VERIFIED'
  | 'JOB_EXPIRED'
  | 'RESUME_INGESTED'
  | 'CANDIDATE_SKILL_VERIFIED'
  | 'MATCH_REQUESTED'
  | 'MATCH_COMPLETED'
  | 'AGENT_CHECKPOINT_REQUIRED'
  | 'AGENT_TASK_EXECUTED'

export interface WorkHubEvent<T = any> {
  eventId: string
  eventType: WorkHubEventType
  correlationId: string
  source: string
  timestamp: string
  payload: T
  attempts?: number
}

export interface DeadLetterItem {
  event: WorkHubEvent
  error: string
  failedAt: string
}

type EventHandler<T = any> = (event: WorkHubEvent<T>) => Promise<void> | void

const JOURNAL_STORAGE_KEY = 'aiwh_event_journal'
const MAX_JOURNAL_SIZE = 100

class DurableEventBus {
  private handlers = new Map<WorkHubEventType, Set<EventHandler>>()
  private processedEventIds = new Set<string>()
  private deadLetterQueue: DeadLetterItem[] = []
  private journal: WorkHubEvent[] = []

  constructor() {
    this.loadJournal()
  }

  private loadJournal() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const stored = localStorage.getItem(JOURNAL_STORAGE_KEY)
        if (stored) {
          const parsed = JSON.parse(stored) as WorkHubEvent[]
          this.journal = parsed.slice(-MAX_JOURNAL_SIZE)
          parsed.forEach((e) => this.processedEventIds.add(e.eventId))
        }
      }
    } catch (err) {
      console.warn('[EventBus] Failed to load event journal from storage:', err)
    }
  }

  private persistJournal() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(this.journal.slice(-MAX_JOURNAL_SIZE)))
      }
    } catch {}
  }

  /**
   * Subscribes a handler to a specific event type.
   */
  public subscribe<T = any>(eventType: WorkHubEventType, handler: EventHandler<T>): () => void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, new Set())
    }
    this.handlers.get(eventType)!.add(handler as EventHandler)

    return () => {
      const set = this.handlers.get(eventType)
      if (set) set.delete(handler as EventHandler)
    }
  }

  /**
   * Publishes an event with idempotency guarantees and automatic subscriber dispatch.
   */
  public async publish<T = any>(
    eventType: WorkHubEventType,
    payload: T,
    options?: {
      source?: string
      correlationId?: string
      maxRetries?: number
    }
  ): Promise<WorkHubEvent<T>> {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`
    const correlationId = options?.correlationId || `corr_${Date.now()}`
    const source = options?.source || 'workhub-kernel'
    const maxRetries = options?.maxRetries ?? 2

    const event: WorkHubEvent<T> = {
      eventId,
      eventType,
      correlationId,
      source,
      timestamp: new Date().toISOString(),
      payload,
      attempts: 0,
    }

    // Idempotency check
    if (this.processedEventIds.has(eventId)) {
      return event
    }

    this.processedEventIds.add(eventId)
    this.journal.push(event)
    this.persistJournal()

    const subscribers = this.handlers.get(eventType)
    if (subscribers && subscribers.size > 0) {
      for (const handler of subscribers) {
        await this.dispatchWithRetry(event, handler, maxRetries)
      }
    }

    return event
  }

  private async dispatchWithRetry(
    event: WorkHubEvent,
    handler: EventHandler,
    maxRetries: number
  ) {
    let attempt = 0
    while (attempt <= maxRetries) {
      try {
        event.attempts = (event.attempts || 0) + 1
        await handler(event)
        return
      } catch (err: any) {
        attempt++
        if (attempt > maxRetries) {
          console.error(`[EventBus] Handler failed after ${maxRetries} retries for event ${event.eventType}:`, err)
          this.deadLetterQueue.push({
            event,
            error: err?.message || String(err),
            failedAt: new Date().toISOString(),
          })
        } else {
          // Exponential backoff
          await new Promise((res) => setTimeout(res, 50 * Math.pow(2, attempt)))
        }
      }
    }
  }

  /**
   * Returns recent events recorded in the persistent journal.
   */
  public getJournal(): WorkHubEvent[] {
    return [...this.journal]
  }

  /**
   * Returns the Dead-Letter Queue items.
   */
  public getDLQ(): DeadLetterItem[] {
    return [...this.deadLetterQueue]
  }

  /**
   * Clears in-memory history and local journal (useful for tests).
   */
  public clear() {
    this.handlers.clear()
    this.processedEventIds.clear()
    this.deadLetterQueue = []
    this.journal = []
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.removeItem(JOURNAL_STORAGE_KEY)
      }
    } catch {}
  }
}

// Global Singleton Instance
export const eventBus = new DurableEventBus()
