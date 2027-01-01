const STORAGE_KEY = 'aiworkhub:saved-searches:v1'

const DEFAULT_FILTERS = {
  activeTab: 'external',
  q: '',
  selectedSource: 'all',
  selectedCategory: 'All',
  language: 'Any language',
  level: 'Any level',
  skill: 'All work types',
  openOnly: false,
  remoteOnly: false,
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function normalizeFilters(value) {
  if (!isRecord(value)) return null
  return {
    activeTab: value.activeTab === 'internal' ? 'internal' : 'external',
    q: typeof value.q === 'string' ? value.q.slice(0, 200) : '',
    selectedSource: typeof value.selectedSource === 'string' ? value.selectedSource : 'all',
    selectedCategory: typeof value.selectedCategory === 'string' ? value.selectedCategory : 'All',
    language: typeof value.language === 'string' ? value.language : 'Any language',
    level: typeof value.level === 'string' ? value.level : 'Any level',
    skill: typeof value.skill === 'string' ? value.skill : 'All work types',
    openOnly: value.openOnly === true,
    remoteOnly: value.remoteOnly === true,
  }
}

function persist(storage, searches) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(searches))
    return true
  } catch {
    return false
  }
}

export function loadSavedSearches(storage) {
  try {
    const parsed = JSON.parse(storage.getItem(STORAGE_KEY) || '[]')
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item) => isRecord(item) && typeof item.id === 'string' && typeof item.name === 'string')
      .map((item) => ({
        id: item.id,
        name: item.name.trim().slice(0, 60),
        filters: normalizeFilters(item.filters) || { ...DEFAULT_FILTERS },
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : '',
      }))
      .filter((item) => item.name.length > 0)
  } catch {
    return []
  }
}

export function saveSavedSearch(storage, input) {
  const name = typeof input?.name === 'string' ? input.name.trim().slice(0, 60) : ''
  if (!name) return { ok: false, reason: 'invalid', searches: loadSavedSearches(storage) }
  const searches = loadSavedSearches(storage)
  if (searches.some((item) => item.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    return { ok: false, reason: 'duplicate', searches }
  }
  const now = new Date().toISOString()
  const id = globalThis.crypto?.randomUUID?.() || `saved-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const next = [...searches, {
    id,
    name,
    filters: normalizeFilters(input.filters) || { ...DEFAULT_FILTERS },
    createdAt: now,
    updatedAt: now,
  }]
  if (!persist(storage, next)) return { ok: false, reason: 'storage', searches }
  return { ok: true, searches: next }
}

export function renameSavedSearch(storage, id, nextName) {
  const name = typeof nextName === 'string' ? nextName.trim().slice(0, 60) : ''
  const searches = loadSavedSearches(storage)
  if (!name) return { ok: false, reason: 'invalid', searches }
  if (searches.some((item) => item.id !== id && item.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    return { ok: false, reason: 'duplicate', searches }
  }
  const next = searches.map((item) => item.id === id
    ? { ...item, name, updatedAt: new Date().toISOString() }
    : item)
  if (!next.some((item) => item.id === id)) return { ok: false, reason: 'missing', searches }
  if (!persist(storage, next)) return { ok: false, reason: 'storage', searches }
  return { ok: true, searches: next }
}

export function deleteSavedSearch(storage, id) {
  const next = loadSavedSearches(storage).filter((item) => item.id !== id)
  persist(storage, next)
  return next
}
