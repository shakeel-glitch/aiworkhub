import assert from 'node:assert/strict'
import test from 'node:test'
import { hasApplicationForJob } from '../plugins/applicationDedup.mjs'

test('detects an existing application for the same worker and project', () => {
  const applications = [
    { workerUid: 'worker-1', projectId: 'project-1' },
    { workerUid: 'worker-2', projectId: 'project-1' },
  ]
  assert.equal(hasApplicationForJob(applications, 'worker-1', 'project-1'), true)
})

test('does not treat another worker or another project as a duplicate', () => {
  const applications = [{ workerUid: 'worker-1', projectId: 'project-1' }]
  assert.equal(hasApplicationForJob(applications, 'worker-2', 'project-1'), false)
  assert.equal(hasApplicationForJob(applications, 'worker-1', 'project-2'), false)
})

test('handles missing or malformed local cache values safely', () => {
  assert.equal(hasApplicationForJob(null, 'worker-1', 'project-1'), false)
  assert.equal(hasApplicationForJob({}, 'worker-1', 'project-1'), false)
  assert.equal(hasApplicationForJob([null, {}], 'worker-1', 'project-1'), false)
})
