/**
 * Dependency-free search normalization and conservative typo matching.
 * Fuzzy expansion is deliberately limited to one edit for tokens of 5+ chars.
 */
export function normalizeSearchText(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[-–—/\\_]+/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function editDistanceAtMostOne(left, right) {
  if (left === right) return true
  if (!left || !right || Math.abs(left.length - right.length) > 1) return false

  let i = 0
  let j = 0
  let edits = 0
  while (i < left.length && j < right.length) {
    if (left[i] === right[j]) {
      i += 1
      j += 1
      continue
    }
    edits += 1
    if (edits > 1) return false
    if (left.length > right.length) i += 1
    else if (right.length > left.length) j += 1
    else {
      i += 1
      j += 1
    }
  }
  if (i < left.length || j < right.length) edits += 1
  return edits <= 1
}

/**
 * Return at most one deterministic vocabulary suggestion for each misspelled
 * query token. Short tokens are excluded to avoid noisy matches.
 */
export function expandFuzzyQueryTokens(queryTokens, vocabulary) {
  const terms = Array.from(new Set(Array.from(vocabulary || []).filter((term) => typeof term === 'string')))
  const expansions = new Set()

  for (const token of queryTokens || []) {
    if (typeof token !== 'string' || token.length < 5 || terms.includes(token)) continue
    const candidates = terms
      .filter((term) => term !== token && term.length >= 5 && editDistanceAtMostOne(token, term))
      .sort((a, b) => Math.abs(a.length - token.length) - Math.abs(b.length - token.length) || a.localeCompare(b))
    if (candidates.length > 0) expansions.add(candidates[0])
  }

  return Array.from(expansions)
}

/** Match a normalized phrase on whole-token boundaries, not inside other words. */
export function containsSearchPhrase(text, phrase) {
  const normalizedPhrase = normalizeSearchText(phrase)
  if (!normalizedPhrase) return false
  return ` ${normalizeSearchText(text)} `.includes(` ${normalizedPhrase} `)
}

const SEARCH_ACRONYMS = new Set(['ai', 'ml', 'js', 'ts', 'py'])

export function isSearchToken(token) {
  return typeof token === 'string' && (token.length > 2 || SEARCH_ACRONYMS.has(token))
}
