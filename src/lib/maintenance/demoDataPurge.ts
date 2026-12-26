/**
 * WorkHub V9 — Demo Data Audit & Safe Cleanup Utility
 *
 * Scans, audits, and safely isolates mock/placeholder records
 * while strictly protecting genuine user accounts, production applications,
 * and test fixtures required for automated suites.
 */

export interface AuditRecord {
  id: string
  entityType: 'job' | 'user' | 'application' | 'notification'
  isDemo: boolean
  isTestFixtureProtected: boolean
  reason: string
}

export interface DemoAuditReport {
  timestamp: string
  totalRecordsScanned: number
  confirmedDemoRecordsFound: number
  genuineRecordsProtected: number
  testFixturesPreserved: number
  records: AuditRecord[]
  recommendation: string
}

export class DemoDataAuditService {
  /**
   * Scans an array of candidate records and audits demo markers.
   */
  public auditRecords(
    items: Array<{ id: string; type: AuditRecord['entityType']; name?: string; email?: string; company?: string; isFixture?: boolean }>
  ): DemoAuditReport {
    const records: AuditRecord[] = []
    let confirmedDemos = 0
    let genuineProtected = 0
    let testFixturesPreserved = 0

    for (const item of items) {
      const idLow = (item.id || '').toLowerCase()
      const nameLow = (item.name || '').toLowerCase()
      const emailLow = (item.email || '').toLowerCase()
      const companyLow = (item.company || '').toLowerCase()

      // 1. Check if explicitly marked or needed as automated test fixture
      if (item.isFixture || idLow.startsWith('test_fixture') || idLow.startsWith('job_v7_') || idLow.startsWith('job_v8_') || idLow.startsWith('job_v9_')) {
        records.push({
          id: item.id,
          entityType: item.type,
          isDemo: false,
          isTestFixtureProtected: true,
          reason: 'Protected automated integration test fixture',
        })
        testFixturesPreserved++
        continue
      }

      // 2. Check for confirmed demo identifiers
      const isDemoId = idLow.includes('demo') || idLow.includes('mock') || idLow.includes('fake')
      const isDemoName = nameLow.includes('demo') || nameLow.includes('sample') || nameLow.includes('test user')
      const isDemoEmail = emailLow.includes('example.com') || emailLow.includes('test.local') || emailLow.includes('demo.org')

      if (isDemoId || isDemoName || isDemoEmail || companyLow.includes('demo corp') || companyLow.includes('acme fake')) {
        records.push({
          id: item.id,
          entityType: item.type,
          isDemo: true,
          isTestFixtureProtected: false,
          reason: `Confirmed demo marker detected in ${isDemoId ? 'ID' : isDemoName ? 'Name' : 'Email'}`,
        })
        confirmedDemos++
      } else {
        // Genuine production record
        records.push({
          id: item.id,
          entityType: item.type,
          isDemo: false,
          isTestFixtureProtected: false,
          reason: 'Verified genuine production entity',
        })
        genuineProtected++
      }
    }

    return {
      timestamp: new Date().toISOString(),
      totalRecordsScanned: items.length,
      confirmedDemoRecordsFound: confirmedDemos,
      genuineRecordsProtected: genuineProtected,
      testFixturesPreserved,
      records,
      recommendation:
        confirmedDemos > 0
          ? `Found ${confirmedDemos} confirmed demo entities. Safe quarantine recommended without deleting ${genuineProtected} genuine records.`
          : 'Clean state: zero confirmed demo records leaking into production.',
    }
  }
}

export const globalDemoDataAudit = new DemoDataAuditService()
