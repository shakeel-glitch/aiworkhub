import assert from 'node:assert/strict'
import test from 'node:test'
import {
  deleteSavedSearch,
  loadSavedSearches,
  renameSavedSearch,
  saveSavedSearch,
} from '../src/lib/savedSearches.mjs'

class MemoryStorage {
  values = new Map()
  getItem(key) { return this.values.get(key) ?? null }
  setItem(key, value) { this.values.set(key, value) }
}

const filters = {
  activeTab: 'external',
  q: 'Telugu annotator',
  selectedSource: 'scale',
  selectedCategory: 'Annotation',
  language: 'Telugu',
  remoteOnly: true,
}

test('saves a named search and restores its filters', () => {
  const storage = new MemoryStorage()
  const saved = saveSavedSearch(storage, { name: 'Telugu remote roles', filters })
  assert.equal(saved.ok, true)
  assert.equal(loadSavedSearches(storage)[0].filters.q, 'Telugu annotator')
  assert.equal(loadSavedSearches(storage)[0].filters.remoteOnly, true)
})

test('rejects blank and duplicate names without overwriting an existing search', () => {
  const storage = new MemoryStorage()
  assert.equal(saveSavedSearch(storage, { name: '  ', filters }).ok, false)
  assert.equal(saveSavedSearch(storage, { name: 'My search', filters }).ok, true)
  const duplicate = saveSavedSearch(storage, { name: 'my SEARCH', filters })
  assert.equal(duplicate.ok, false)
  assert.equal(duplicate.reason, 'duplicate')
  assert.equal(duplicate.searches.length, 1)
})

test('renames a saved search and rejects a conflicting name', () => {
  const storage = new MemoryStorage()
  const first = saveSavedSearch(storage, { name: 'First', filters })
  const second = saveSavedSearch(storage, { name: 'Second', filters })
  assert.equal(renameSavedSearch(storage, first.searches[0].id, 'Second').ok, false)
  assert.equal(renameSavedSearch(storage, first.searches[0].id, 'Priority roles').ok, true)
  assert.equal(loadSavedSearches(storage)[0].name, 'Priority roles')
  assert.equal(second.ok, true)
})

test('deletes only the selected search', () => {
  const storage = new MemoryStorage()
  saveSavedSearch(storage, { name: 'Keep', filters })
  const second = saveSavedSearch(storage, { name: 'Delete', filters })
  const remaining = deleteSavedSearch(storage, second.searches[1].id)
  assert.deepEqual(remaining.map((item) => item.name), ['Keep'])
})

test('handles malformed stored JSON without crashing', () => {
  const storage = new MemoryStorage()
  storage.setItem('aiworkhub:saved-searches:v1', '{broken')
  assert.deepEqual(loadSavedSearches(storage), [])
})
