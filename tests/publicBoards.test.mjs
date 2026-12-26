import assert from 'node:assert/strict'
import test from 'node:test'
import { isRelevantPublicTitle, mapGreenhouseJob, mapLeverJob } from '../plugins/publicBoards.mjs'

test('keeps an AI role with a specific https apply link', () => {
  const job = mapGreenhouseJob('scaleai', 'Scale AI', {
    id: 42,
    title: 'Hindi Linguist',
    absolute_url: 'https://job-boards.greenhouse.io/scaleai/jobs/42',
    location: { name: 'Remote' },
    updated_at: '2026-12-04T12:00:00Z',
  })
  assert.equal(job?.canonicalApplicationUrl, 'https://job-boards.greenhouse.io/scaleai/jobs/42')
  assert.equal(job?.company, 'Scale AI')
  assert.equal(job?.compensation, null)
  assert.equal(job?.isRemote, true)
})

test('drops sales roles and links that are not https', () => {
  assert.equal(
    mapGreenhouseJob('scaleai', 'Scale AI', {
      id: 7,
      title: 'Account Executive, Army',
      absolute_url: 'https://job-boards.greenhouse.io/scaleai/jobs/7',
    }),
    null
  )
  assert.equal(
    mapLeverJob('cohere', 'Cohere', {
      id: 'abc',
      text: 'AI Safety Researcher',
      hostedUrl: 'http://jobs.lever.co/cohere/abc',
    }),
    null
  )
})

test('title filter keeps training work and drops general research', () => {
  assert.equal(isRelevantPublicTitle('RLHF Data Annotation Lead'), true)
  assert.equal(isRelevantPublicTitle('Hindi Linguist'), true)
  assert.equal(isRelevantPublicTitle('Machine Learning Research Scientist, Evaluations'), true)
  assert.equal(isRelevantPublicTitle('Forward Deployed Engineer'), true)
  assert.equal(isRelevantPublicTitle('Account Executive, Army'), false)
  assert.equal(isRelevantPublicTitle('Research Operations Lead, Biology'), false)
  assert.equal(isRelevantPublicTitle('Policy Advocacy - Political Research'), false)
})
