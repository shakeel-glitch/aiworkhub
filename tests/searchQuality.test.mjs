import assert from 'node:assert/strict'
import test from 'node:test'
import {
  editDistanceAtMostOne,
  expandFuzzyQueryTokens,
  normalizeSearchText,
} from '../src/lib/intelligence/searchQuality.mjs'

test('normalizes accents, punctuation, hyphens, and mixed casing', () => {
  assert.equal(normalizeSearchText('  Déjà-vu / AI-Training & R&D!  '), 'deja vu ai training and r and d')
})

test('accepts one insertion, deletion, or substitution', () => {
  assert.equal(editDistanceAtMostOne('transcripton', 'transcription'), true)
  assert.equal(editDistanceAtMostOne('python', 'pythn'), true)
  assert.equal(editDistanceAtMostOne('python', 'pythox'), true)
})

test('rejects multiple edits and unrelated terms', () => {
  assert.equal(editDistanceAtMostOne('transcripton', 'translation'), false)
  assert.equal(editDistanceAtMostOne('python', 'manager'), false)
})

test('suggests one deterministic typo correction for long tokens only', () => {
  assert.deepEqual(
    expandFuzzyQueryTokens(['transcripton', 'ai', 'python'], ['transcription', 'transcriptional', 'python']),
    ['transcription']
  )
})

test('does not fuzzy-expand exact words or short query tokens', () => {
  assert.deepEqual(expandFuzzyQueryTokens(['ai', 'python'], ['aim', 'python']), [])
})

test('accepts Map iterator vocabularies used by the live index', () => {
  const vocabulary = new Map([['transcription', 1]]).keys()
  assert.deepEqual(expandFuzzyQueryTokens(['transcripton'], vocabulary), ['transcription'])
})

test('matches whole phrases without substring false positives', async () => {
  const { containsSearchPhrase } = await import('../src/lib/intelligence/searchQuality.mjs')
  assert.equal(containsSearchPhrase('Senior AI Training Specialist', 'ai training'), true)
  assert.equal(containsSearchPhrase('Education coordinator', 'cat'), false)
})

test('keeps common technical acronyms searchable while ignoring arbitrary short tokens', async () => {
  const { isSearchToken } = await import('../src/lib/intelligence/searchQuality.mjs')
  assert.equal(isSearchToken('ai'), true)
  assert.equal(isSearchToken('ml'), true)
  assert.equal(isSearchToken('python'), true)
  assert.equal(isSearchToken('hr'), false)
})

test('handles insertions and deletions at either token boundary', () => {
  assert.equal(editDistanceAtMostOne('xpython', 'python'), true)
  assert.equal(editDistanceAtMostOne('pythonx', 'python'), true)
  assert.equal(editDistanceAtMostOne('python', 'xpython'), true)
  assert.equal(editDistanceAtMostOne('python', 'pythonx'), true)
})

test('rejects transpositions because they require two edits', () => {
  assert.equal(editDistanceAtMostOne('pyhton', 'python'), false)
  assert.equal(editDistanceAtMostOne('transcriptoin', 'transcription'), false)
})

test('chooses a stable lexical candidate when typo candidates tie', () => {
  assert.deepEqual(
    expandFuzzyQueryTokens(['caterr'], ['cater', 'catter', 'caterer']),
    ['cater']
  )
})

test('normalizes Unicode compatibility characters and repeated separators', () => {
  assert.equal(normalizeSearchText('ＡＩ---Trainer___東京'), 'ai trainer 東京')
})

test('normalizes punctuation consistently for phrase matching', async () => {
  const { containsSearchPhrase } = await import('../src/lib/intelligence/searchQuality.mjs')
  assert.equal(containsSearchPhrase('Senior AI/ML—Trainer', 'ai ml trainer'), true)
  assert.equal(containsSearchPhrase('Senior AI Trainer', 'senior ai'), true)
  assert.equal(containsSearchPhrase('Senior AI Trainer', 'ai trainer plus'), false)
})
