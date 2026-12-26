import { buildUnsolvedCase, FAKE_CASES, REPO_FILES, REPO_NAME } from './data/fakeCases'
import type { InvestigationCase, RepoFile } from './types'

/**
 * Screen 2 uses fake data only.
 * These functions mirror the backend API contract from the design doc
 * so swapping in FastAPI later stays isolated to this file.
 */
export function getRepoName(): string {
  return REPO_NAME
}

export function listFiles(): RepoFile[] {
  return REPO_FILES
}

export function getFile(path: string): RepoFile {
  return REPO_FILES.find((f) => f.path === path) ?? REPO_FILES[0]
}

export function getCaseForLine(filePath: string, line: number): InvestigationCase {
  const key = `${filePath}:${line}`
  const found = FAKE_CASES[key]
  if (found) return found

  const file = getFile(filePath)
  const text = file.lines[line - 1] ?? ''
  return buildUnsolvedCase(filePath, line, text)
}

export function listFeaturedCases(): InvestigationCase[] {
  return Object.values(FAKE_CASES)
}

export function askFakeQuestion(baseCase: InvestigationCase, question: string): InvestigationCase {
  const q = question.trim()
  if (!q) return baseCase

  if (baseCase.unsolved) {
    return {
      ...baseCase,
      question: q,
      verdict: `Searched again for "${q}", but no commit, PR, or issue provides direct proof for line ${baseCase.line}.`,
    }
  }

  const lower = q.toLowerCase()
  if (lower.includes('delete') || lower.includes('remove') || lower.includes('safe') || lower.includes('break')) {
    const riskSummary =
      baseCase.risk.level === 'high'
        ? `Be careful—deleting this line is risky (${baseCase.risk.score}/100). It fixed a real bug, is used in ${baseCase.risk.callers.length} places, and has no test.`
        : baseCase.risk.level === 'medium'
          ? `Double-check before removing (${baseCase.risk.score}/100). It appears to be used in ${baseCase.risk.callers.length} places.`
          : `Probably safe to remove (${baseCase.risk.score}/100). Check the tests first just in case.`
    return {
      ...baseCase,
      question: q,
      verdict: `${riskSummary} Original reason: ${baseCase.verdict}`,
    }
  }

  if (lower.includes('who') || lower.includes('author') || lower.includes('when')) {
    const primary = baseCase.evidence[0]
    return {
      ...baseCase,
      question: q,
      verdict: primary
        ? `Introduced by ${primary.author} on ${primary.date} in commit ${primary.ref} ("${primary.title}"). ${baseCase.verdict}`
        : baseCase.verdict,
    }
  }

  return {
    ...baseCase,
    question: q,
    verdict: `Based only on the pinned evidence: ${baseCase.verdict}`,
  }
}
