const ARABIC_DIACRITICS_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g
const LATIN_DIACRITICS_RE = /[\u0300-\u036f]/g
const NON_ALNUM_RE = /[^\p{L}\p{N}\s]+/gu
const SURAH_PREFIX_RE = /^(?:surah|sura|surat|sorah)\s+/
const ARABIC_ARTICLE_RE = /^(?:al|el|an|ar|as|at|az|ad|ash|adh)(?=[a-z]{2,})/

export function normalizeSearchText(input: string): string {
  return input
    .normalize('NFD')
    .replace(LATIN_DIACRITICS_RE, '')
    .replace(ARABIC_DIACRITICS_RE, '')
    .toLowerCase()
    .replace(/['’`‘\-_–—]+/g, ' ')
    .replace(NON_ALNUM_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function stripArabicArticle(word: string): string {
  const collapsed = word.replace(/\s+/g, '')
  return collapsed.replace(ARABIC_ARTICLE_RE, '')
}

/**
 * Folds common Arabic-to-English transliteration variants into a shared phonetic key
 * (e.g. "fathia" / "fateha" / "fatihah" -> "fatiha", "yaseen" / "yasin" -> "yasin",
 * "rahmaan" / "rehman" -> "rahman", "ikhlaas" / "iklas" -> "iklas").
 */
export function phoneticKey(input: string): string {
  let s = normalizeSearchText(input).replace(SURAH_PREFIX_RE, '').replace(/\s+/g, '')
  if (!s) return ''
  s = s
    .replace(/ph/g, 'f')
    .replace(/kh/g, 'k')
    .replace(/gh/g, 'g')
    .replace(/dh|th/g, 't')
    .replace(/sh/g, 's')
    .replace(/aa+/g, 'a')
    .replace(/ee+|ie|ei/g, 'i')
    .replace(/oo+|ou|uu+/g, 'u')
    .replace(/q/g, 'k')
    .replace(/z/g, 's')
    .replace(/e/g, 'a')
    .replace(/o/g, 'u')
    .replace(/y/g, 'i')
    .replace(/(.)\1+/g, '$1')
  // Strip silent trailing 'h' (e.g. fatihah / baqarah / qiyamah -> fatiha / baqara / qiyama)
  if (s.length > 3 && s.endsWith('h')) s = s.slice(0, -1)
  return s
}

/**
 * Damerau-Levenshtein distance (insert, delete, substitute, and adjacent transposition).
 */
export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  if (m === 0) return n
  if (n === 0) return m
  if (a === b) return 0

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0))
  for (let i = 0; i <= m; i += 1) dp[i][0] = i
  for (let j = 0; j <= n; j += 1) dp[0][j] = j

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let best = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, dp[i - 2][j - 2] + 1)
      }
      dp[i][j] = best
    }
  }
  return dp[m][n]
}

export function maxAllowedEdits(len: number): number {
  if (len <= 2) return 0
  if (len <= 4) return 1
  if (len <= 7) return 2
  return 3
}

/**
 * Returns true if `query` appears as an ordered subsequence of `target`
 * (helps abbreviated or vowel-less inputs like "bqrh" -> "baqarah", "fth" -> "fatihah").
 */
function isOrderedSubsequence(query: string, target: string): boolean {
  if (query.length < 3 || query.length >= target.length) return false
  let qi = 0
  for (let ti = 0; ti < target.length && qi < query.length; ti += 1) {
    if (query[qi] === target[ti]) qi += 1
  }
  return qi === query.length
}

/**
 * Scores how closely a single query token matches a single target token (0 = no match, 100 = exact).
 */
export function scoreTokenMatch(rawQueryTok: string, rawTargetTok: string): number {
  if (!rawQueryTok || !rawTargetTok) return 0
  if (rawQueryTok === rawTargetTok) return 100
  if (rawTargetTok.startsWith(rawQueryTok)) return 90
  if (rawQueryTok.length >= 3 && rawTargetTok.includes(rawQueryTok)) return 82

  const qPh = phoneticKey(rawQueryTok)
  const tPh = phoneticKey(rawTargetTok)
  if (qPh && tPh) {
    if (qPh === tPh) return 86
    if (qPh.length >= 2 && tPh.startsWith(qPh)) return 76
    if (qPh.length >= 3 && tPh.includes(qPh)) return 68
  }

  const maxLen = Math.max(rawQueryTok.length, rawTargetTok.length)
  const allowed = maxAllowedEdits(maxLen)
  if (allowed > 0) {
    const dist = damerauLevenshtein(rawQueryTok, rawTargetTok)
    if (dist <= allowed) {
      return Math.max(40, Math.round((1 - dist / maxLen) * 84))
    }
    if (qPh.length >= 3 && tPh.length >= 3) {
      const pMax = Math.max(qPh.length, tPh.length)
      const pAllowed = maxAllowedEdits(pMax)
      const pDist = damerauLevenshtein(qPh, tPh)
      if (pDist <= pAllowed) {
        return Math.max(36, Math.round((1 - pDist / pMax) * 76))
      }
    }
  }

  if (isOrderedSubsequence(rawQueryTok, rawTargetTok) && rawQueryTok.length >= 3) {
    return Math.round(45 + (rawQueryTok.length / rawTargetTok.length) * 20)
  }

  return 0
}

/**
 * Computes a 0–100 fuzzy match score for `query` against one or more `candidates`.
 * Handles exact substrings, transliteration variants, missing vowels, transpositions, and typos.
 */
export function fuzzyMatchScore(query: string, candidates: readonly string[]): number {
  const qClean = normalizeSearchText(query).replace(SURAH_PREFIX_RE, '')
  if (!qClean) return 0
  const qCompact = qClean.replace(/\s+/g, '')
  const qCore = stripArabicArticle(qCompact)
  const qTokens = qClean.split(' ').filter((t) => t.length > 0)

  let bestScore = 0

  for (const cand of candidates) {
    if (!cand) continue
    const tClean = normalizeSearchText(cand)
    if (!tClean) continue
    const tCompact = tClean.replace(/\s+/g, '')
    const tCore = stripArabicArticle(tCompact)

    if (tClean === qClean || tCompact === qCompact || (qCore.length >= 2 && tCore === qCore)) {
      return 100
    }
    if (tClean.startsWith(qClean) || (qCore.length >= 2 && tCore.startsWith(qCore))) {
      bestScore = Math.max(bestScore, 93)
      continue
    }
    if (qClean.length >= 2 && (tClean.includes(qClean) || tCompact.includes(qCompact))) {
      bestScore = Math.max(bestScore, 86)
      continue
    }

    // Whole-string comparison (great for "al fatiha" vs "alfatiha" or "baqara" vs "al baqarah")
    bestScore = Math.max(bestScore, scoreTokenMatch(qCompact, tCompact))
    if (qCore.length >= 3 && tCore.length >= 3) {
      bestScore = Math.max(bestScore, scoreTokenMatch(qCore, tCore))
    }

    // Token-by-token match (every query token matches some target word or Arabic-stripped variant)
    const tTokens = tClean.split(' ').filter((t) => t.length > 0)
    const expandedTargets = new Set<string>(tTokens)
    for (const tok of tTokens) {
      const stripped = stripArabicArticle(tok)
      if (stripped && stripped !== tok) expandedTargets.add(stripped)
    }
    const targetList = [...expandedTargets]

    if (qTokens.length > 0 && targetList.length > 0) {
      let sum = 0
      let matched = 0
      for (const qt of qTokens) {
        const qStripped = stripArabicArticle(qt)
        let tokBest = 0
        for (const tt of targetList) {
          tokBest = Math.max(tokBest, scoreTokenMatch(qt, tt))
          if (qStripped && qStripped !== qt && qStripped.length >= 2) {
            tokBest = Math.max(tokBest, scoreTokenMatch(qStripped, tt))
          }
          if (tokBest >= 95) break
        }
        if (tokBest > 0) {
          sum += tokBest
          matched += 1
        }
      }
      if (matched === qTokens.length) {
        bestScore = Math.max(bestScore, Math.round(sum / qTokens.length))
      } else if (qTokens.length >= 2 && matched >= Math.ceil(qTokens.length * 0.6)) {
        bestScore = Math.max(bestScore, Math.round((sum / qTokens.length) * 0.72))
      }
    }
  }

  return bestScore
}

/**
 * Finds the best snippet window around a matched or approximately matched query word.
 */
export function buildFuzzySnippet(text: string, query: string, maxLen = 120): string {
  const trimmed = text.trim()
  if (!trimmed) return ''
  const lowerText = trimmed.toLowerCase()
  const lowerQuery = query.trim().toLowerCase()
  const exactIdx = lowerQuery ? lowerText.indexOf(lowerQuery) : -1
  if (exactIdx >= 0) {
    return trimmed.slice(Math.max(0, exactIdx - 32), exactIdx + maxLen - 32).trim()
  }

  const qTokens = normalizeSearchText(query).split(' ').filter((t) => t.length >= 3)
  if (qTokens.length > 0) {
    let bestScore = 0
    let bestPos = 0
    const wordRe = /[\p{L}\p{N}]+/gu
    let match: RegExpExecArray | null
    while ((match = wordRe.exec(trimmed)) !== null) {
      const w = match[0].toLowerCase()
      if (w.length < 2) continue
      for (const qt of qTokens) {
        const s = scoreTokenMatch(qt, w)
        if (s > bestScore) {
          bestScore = s
          bestPos = match.index
          if (s >= 90) break
        }
      }
      if (bestScore >= 90) break
    }
    if (bestScore >= 40) {
      return trimmed.slice(Math.max(0, bestPos - 32), bestPos + maxLen - 32).trim()
    }
  }

  return trimmed.slice(0, maxLen)
}
