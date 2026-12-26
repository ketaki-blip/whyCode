import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import {
  SEED_EVAL_QUESTIONS,
  SEED_REPOS,
  SEED_SAVED_CASES,
  SEED_ZOMBIES,
} from '../data/seedData'
import type {
  AppRoute,
  AppSettings,
  EvalQuestion,
  InvestigationCase,
  RepoRecord,
  SavedCaseEntry,
  ZombieItem,
} from '../types'

interface IndexingProgress {
  repoSlug: string
  stage: 'cloning' | 'commits' | 'prs' | 'issues' | 'embeddings' | 'done'
  commits: number
  targetCommits: number
  prs: number
  targetPrs: number
  issues: number
  targetIssues: number
}

interface WorkspaceContextValue {
  route: AppRoute
  setRoute: (route: AppRoute) => void
  authMode: 'signin' | 'signup'
  setAuthMode: (mode: 'signin' | 'signup') => void
  repos: RepoRecord[]
  activeRepoSlug: string
  setActiveRepoSlug: (slug: string) => void
  activeFilePath: string
  activeLine: number | null
  setActiveSelection: (file: string, line: number | null) => void
  openCase: (file: string, line: number, repoSlug?: string) => void
  openTimeline: (file: string, line: number, repoSlug?: string) => void
  savedCases: SavedCaseEntry[]
  upsertSavedCase: (c: InvestigationCase, options?: { bookmark?: boolean }) => void
  toggleBookmark: (file: string, line: number, repoSlug?: string) => void
  isBookmarked: (file: string, line: number, repoSlug?: string) => boolean
  updateCaseStatus: (id: string, status: SavedCaseEntry['status']) => void
  zombies: ZombieItem[]
  updateZombieStatus: (id: string, status: ZombieItem['status']) => void
  evalQuestions: EvalQuestion[]
  evalRunning: boolean
  runEvalSuite: () => void
  settings: AppSettings
  updateSettings: (patch: Partial<AppSettings>) => void
  quotaUsed: number
  quotaLimit: number
  consumeQuota: () => boolean
  resetQuota: () => void
  indexing: IndexingProgress | null
  indexRepoFromUrl: (rawUrl: string) => { ok: boolean; error?: string; slug?: string }
  clearIndexing: () => void
  indexModalOpen: boolean
  setIndexModalOpen: (open: boolean) => void
  commandOpen: boolean
  setCommandOpen: (open: boolean) => void
  pendingRepoUrl: string
  setPendingRepoUrl: (url: string) => void
}

const STORAGE_KEY = 'whycode_workspace_v1'

const DEFAULT_SETTINGS: AppSettings = {
  reducedMotion: false,
  cardTilt: true,
  compactCode: false,
  simulateRateLimit: false,
  githubTokenSaved: false,
  geminiKeySaved: false,
  llmModel: 'gemini-3.5-flash-lite',
  embedModel: 'gemini-embedding-2 (768d)',
}

interface PersistedWorkspace {
  repos: RepoRecord[]
  savedCases: SavedCaseEntry[]
  zombies: ZombieItem[]
  settings: AppSettings
  quotaUsed: number
}

function loadPersisted(): Partial<PersistedWorkspace> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Partial<PersistedWorkspace>
  } catch {
    return {}
  }
}

const GITHUB_REPO_RE = /^https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const initial = loadPersisted()

  const [route, setRoute] = useState<AppRoute>('landing')
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [repos, setRepos] = useState<RepoRecord[]>(
    initial.repos?.length ? initial.repos : SEED_REPOS,
  )
  const [activeRepoSlug, setActiveRepoSlug] = useState<string>('acme/payments')
  const [activeFilePath, setActiveFilePath] = useState<string>('retry.py')
  const [activeLine, setActiveLine] = useState<number | null>(42)
  const [savedCases, setSavedCases] = useState<SavedCaseEntry[]>(
    initial.savedCases?.length ? initial.savedCases : SEED_SAVED_CASES,
  )
  const [zombies, setZombies] = useState<ZombieItem[]>(
    initial.zombies?.length ? initial.zombies : SEED_ZOMBIES,
  )
  const [evalQuestions, setEvalQuestions] = useState<EvalQuestion[]>(SEED_EVAL_QUESTIONS)
  const [evalRunning, setEvalRunning] = useState(false)
  const [settings, setSettings] = useState<AppSettings>({
    ...DEFAULT_SETTINGS,
    ...initial.settings,
  })
  const [quotaUsed, setQuotaUsed] = useState<number>(initial.quotaUsed ?? 6)
  const quotaLimit = 25
  const [indexing, setIndexing] = useState<IndexingProgress | null>(null)
  const [indexModalOpen, setIndexModalOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [pendingRepoUrl, setPendingRepoUrl] = useState('')

  useEffect(() => {
    try {
      const payload: PersistedWorkspace = {
        repos,
        savedCases,
        zombies,
        settings,
        quotaUsed,
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // Ignore storage failures.
    }
  }, [repos, savedCases, zombies, settings, quotaUsed])

  const setActiveSelection = useCallback((file: string, line: number | null) => {
    setActiveFilePath(file)
    setActiveLine(line)
  }, [])

  const openCase = useCallback((file: string, line: number, repoSlug?: string) => {
    if (repoSlug) setActiveRepoSlug(repoSlug)
    setActiveFilePath(file)
    setActiveLine(line)
    setRoute('case')
  }, [])

  const openTimeline = useCallback((file: string, line: number, repoSlug?: string) => {
    if (repoSlug) setActiveRepoSlug(repoSlug)
    setActiveFilePath(file)
    setActiveLine(line)
    setRoute('timeline')
  }, [])

  const upsertSavedCase = useCallback(
    (c: InvestigationCase, options?: { bookmark?: boolean }) => {
      setSavedCases((prev) => {
        const idx = prev.findIndex(
          (item) => item.repo === c.repo && item.file === c.file && item.line === c.line,
        )
        const existing = idx >= 0 ? prev[idx] : undefined
        const nextEntry: SavedCaseEntry = {
          id: existing?.id ?? `saved-${c.caseId}-${c.file}-${c.line}`,
          caseId: c.caseId,
          repo: c.repo,
          file: c.file,
          line: c.line,
          snippet: c.codeSnippet,
          verdictPreview: c.verdict.slice(0, 96),
          confidence: c.confidence,
          riskLevel: c.risk.level,
          status: c.unsolved ? 'unsolved' : existing?.status ?? 'open',
          bookmarked: options?.bookmark ?? existing?.bookmarked ?? false,
          updatedAt: 'Just now',
          note: existing?.note,
        }
        if (idx >= 0) {
          const clone = [...prev]
          clone[idx] = nextEntry
          return clone
        }
        return [nextEntry, ...prev]
      })
    },
    [],
  )

  const toggleBookmark = useCallback(
    (file: string, line: number, repoSlug?: string) => {
      const targetRepo = repoSlug ?? activeRepoSlug
      setSavedCases((prev) => {
        const idx = prev.findIndex(
          (item) => item.repo === targetRepo && item.file === file && item.line === line,
        )
        if (idx >= 0) {
          const clone = [...prev]
          clone[idx] = { ...clone[idx], bookmarked: !clone[idx].bookmarked, updatedAt: 'Just now' }
          return clone
        }
        return prev
      })
    },
    [activeRepoSlug],
  )

  const isBookmarked = useCallback(
    (file: string, line: number, repoSlug?: string) => {
      const targetRepo = repoSlug ?? activeRepoSlug
      return savedCases.some(
        (item) =>
          item.repo === targetRepo && item.file === file && item.line === line && item.bookmarked,
      )
    },
    [activeRepoSlug, savedCases],
  )

  const updateCaseStatus = useCallback((id: string, status: SavedCaseEntry['status']) => {
    setSavedCases((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status, updatedAt: 'Just now' } : item)),
    )
  }, [])

  const updateZombieStatus = useCallback((id: string, status: ZombieItem['status']) => {
    setZombies((prev) => prev.map((z) => (z.id === id ? { ...z, status } : z)))
  }, [])

  const runEvalSuite = useCallback(() => {
    if (evalRunning) return
    setEvalRunning(true)
    setEvalQuestions((prev) => prev.map((q) => ({ ...q, lastResult: 'pending' })))

    SEED_EVAL_QUESTIONS.forEach((orig, idx) => {
      window.setTimeout(() => {
        setEvalQuestions((prev) =>
          prev.map((q) => (q.id === orig.id ? { ...q, lastResult: orig.lastResult } : q)),
        )
        if (idx === SEED_EVAL_QUESTIONS.length - 1) {
          setEvalRunning(false)
        }
      }, 45 * (idx + 1))
    })
  }, [evalRunning])

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }))
  }, [])

  const consumeQuota = useCallback(() => {
    if (settings.simulateRateLimit || quotaUsed >= quotaLimit) {
      return false
    }
    setQuotaUsed((u) => Math.min(quotaLimit, u + 1))
    return true
  }, [quotaUsed, settings.simulateRateLimit])

  const resetQuota = useCallback(() => {
    setQuotaUsed(0)
    setSettings((prev) => ({ ...prev, simulateRateLimit: false }))
  }, [])

  const clearIndexing = useCallback(() => {
    setIndexing(null)
  }, [])

  const indexRepoFromUrl = useCallback(
    (rawUrl: string) => {
      const trimmed = rawUrl.trim()
      const match = GITHUB_REPO_RE.exec(trimmed)
      if (!match) {
        return {
          ok: false,
          error: 'Use a public GitHub URL like https://github.com/owner/repo',
        }
      }

      const owner = match[1]
      const repoName = match[2]
      const slug = `${owner}/${repoName}`

      const existing = repos.find((r) => r.slug.toLowerCase() === slug.toLowerCase())
      if (existing) {
        setActiveRepoSlug(existing.slug)
        setActiveFilePath(existing.defaultFile)
        setActiveLine(existing.defaultLine)
        return { ok: true, slug: existing.slug }
      }

      const hash = Math.abs(slug.split('').reduce((acc, c) => acc * 31 + c.charCodeAt(0), 11))
      const targetCommits = 240 + (hash % 680)
      const targetPrs = 55 + (hash % 180)
      const targetIssues = 40 + (hash % 150)

      const newRepo: RepoRecord = {
        id: `repo-${Date.now()}`,
        slug,
        url: `https://github.com/${slug}`,
        description: 'Indexed public repository (sample preview dataset).',
        language: 'Python',
        status: 'indexing',
        commits: 0,
        prs: 0,
        issues: 0,
        indexedAt: 'Indexing...',
        defaultFile: 'retry.py',
        defaultLine: 42,
      }

      setRepos((prev) => [newRepo, ...prev])
      setActiveRepoSlug(slug)
      setIndexing({
        repoSlug: slug,
        stage: 'cloning',
        commits: 0,
        targetCommits,
        prs: 0,
        targetPrs,
        issues: 0,
        targetIssues,
      })

      window.setTimeout(() => {
        setIndexing({
          repoSlug: slug,
          stage: 'commits',
          commits: Math.round(targetCommits * 0.65),
          targetCommits,
          prs: 0,
          targetPrs,
          issues: 0,
          targetIssues,
        })
      }, 450)

      window.setTimeout(() => {
        setIndexing({
          repoSlug: slug,
          stage: 'prs',
          commits: targetCommits,
          targetCommits,
          prs: Math.round(targetPrs * 0.7),
          targetPrs,
          issues: 0,
          targetIssues,
        })
      }, 950)

      window.setTimeout(() => {
        setIndexing({
          repoSlug: slug,
          stage: 'issues',
          commits: targetCommits,
          targetCommits,
          prs: targetPrs,
          targetPrs,
          issues: Math.round(targetIssues * 0.8),
          targetIssues,
        })
      }, 1450)

      window.setTimeout(() => {
        setIndexing({
          repoSlug: slug,
          stage: 'embeddings',
          commits: targetCommits,
          targetCommits,
          prs: targetPrs,
          targetPrs,
          issues: targetIssues,
          targetIssues,
        })
      }, 1900)

      window.setTimeout(() => {
        setIndexing({
          repoSlug: slug,
          stage: 'done',
          commits: targetCommits,
          targetCommits,
          prs: targetPrs,
          targetPrs,
          issues: targetIssues,
          targetIssues,
        })
        setRepos((prev) =>
          prev.map((r) =>
            r.slug === slug
              ? {
                  ...r,
                  status: 'indexed',
                  commits: targetCommits,
                  prs: targetPrs,
                  issues: targetIssues,
                  indexedAt: new Date().toISOString().slice(0, 10),
                }
              : r,
          ),
        )
      }, 2400)

      return { ok: true, slug }
    },
    [repos],
  )

  return (
    <WorkspaceContext.Provider
      value={{
        route,
        setRoute,
        authMode,
        setAuthMode,
        repos,
        activeRepoSlug,
        setActiveRepoSlug,
        activeFilePath,
        activeLine,
        setActiveSelection,
        openCase,
        openTimeline,
        savedCases,
        upsertSavedCase,
        toggleBookmark,
        isBookmarked,
        updateCaseStatus,
        zombies,
        updateZombieStatus,
        evalQuestions,
        evalRunning,
        runEvalSuite,
        settings,
        updateSettings,
        quotaUsed,
        quotaLimit,
        consumeQuota,
        resetQuota,
        indexing,
        indexRepoFromUrl,
        clearIndexing,
        indexModalOpen,
        setIndexModalOpen,
        commandOpen,
        setCommandOpen,
        pendingRepoUrl,
        setPendingRepoUrl,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  )
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider')
  return ctx
}
