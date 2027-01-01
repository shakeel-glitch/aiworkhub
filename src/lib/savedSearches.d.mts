export type SavedJobSearchFilters = {
  activeTab: 'external' | 'internal'
  q: string
  selectedSource: string
  selectedCategory: string
  language: string
  level: string
  skill: string
  openOnly: boolean
  remoteOnly: boolean
}

export type SavedJobSearch = {
  id: string
  name: string
  filters: SavedJobSearchFilters
  createdAt: string
  updatedAt: string
}

export function loadSavedSearches(storage: Storage): SavedJobSearch[]
export function saveSavedSearch(
  storage: Storage,
  input: { name: string; filters: Partial<SavedJobSearchFilters> },
): { ok: boolean; reason?: string; searches: SavedJobSearch[] }
export function renameSavedSearch(
  storage: Storage,
  id: string,
  nextName: string,
): { ok: boolean; reason?: string; searches: SavedJobSearch[] }
export function deleteSavedSearch(storage: Storage, id: string): SavedJobSearch[]
