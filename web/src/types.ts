export type EvidenceKind = 'commit' | 'pr' | 'issue' | 'related'

export type AppRoute =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'case'
  | 'cases'
  | 'timeline'
  | 'zombie'
  | 'ask'
  | 'eval'
  | 'settings'

export interface EvidenceItem {
  id: string
  kind: EvidenceKind
  ref: string
  title: string
  summary: string
  author: string
  date: string
  url: string
  /** Optional subtle card tilt in degrees, capped within [-1, 1]. */
  tilt: number
}

export type ConfidenceLevel = 'high' | 'medium' | 'none'
export type RiskLevel = 'high' | 'medium' | 'low'

export interface CallerInfo {
  name: string
  file: string
  line: number
}

export interface TestInfo {
  name: string
  file: string
  coversLine: boolean
}

export interface RiskAssessment {
  score: number
  level: RiskLevel
  bugLinked: boolean
  callers: CallerInfo[]
  tests: TestInfo[]
  note: string
}

export interface SearchedScope {
  commits: number
  prs: number
  issues: number
  vectorDocs: number
  note: string
}

export interface InvestigationCase {
  caseId: string
  repo: string
  file: string
  line: number
  codeSnippet: string
  question?: string
  verdict: string
  confidence: ConfidenceLevel
  citations: string[]
  evidence: EvidenceItem[]
  risk: RiskAssessment
  searched: SearchedScope
  unsolved?: boolean
}

export interface RepoFile {
  path: string
  language: 'python' | 'typescript'
  lines: string[]
  summary: string
  defaultLine: number
}

export interface RepoRecord {
  id: string
  slug: string
  url: string
  description: string
  language: string
  status: 'indexed' | 'indexing' | 'queued'
  commits: number
  prs: number
  issues: number
  indexedAt: string
  defaultFile: string
  defaultLine: number
  isDemo?: boolean
}

export interface SavedCaseEntry {
  id: string
  caseId: string
  repo: string
  file: string
  line: number
  snippet: string
  verdictPreview: string
  confidence: ConfidenceLevel
  riskLevel: RiskLevel
  status: 'open' | 'verified' | 'unsolved'
  bookmarked: boolean
  updatedAt: string
  note?: string
}

export interface TimelineEntry {
  sha: string
  shortSha: string
  stage: 'created' | 'changed' | 'fixed' | 'last_touched'
  date: string
  author: string
  message: string
  prRef?: string
  issueRef?: string
  diffSummary: string
  codeSnapshot: string[]
  highlightLine: number
  url: string
}

export interface LineTimeline {
  key: string
  repo: string
  file: string
  line: number
  label: string
  entries: TimelineEntry[]
}

export interface ZombieItem {
  id: string
  repo: string
  file: string
  line: number
  commentOrCode: string
  linkedIssue: string
  issueTitle: string
  closedDate: string
  reason: string
  riskLevel: RiskLevel
  riskScore: number
  status: 'flagged' | 'reviewed' | 'dismissed'
}

export interface VectorDoc {
  id: string
  repo: string
  kind: 'commit' | 'pr' | 'issue'
  ref: string
  title: string
  body: string
  author: string
  date: string
  url: string
  tags: string[]
}

export interface EvalQuestion {
  id: string
  category: 'why' | 'citation' | 'unsolved' | 'risk' | 'zombie'
  repo: string
  file: string
  line: number
  prompt: string
  expectedConfidence: ConfidenceLevel
  expectedCitation: string | null
  groundTruth: string
  lastResult: 'pass' | 'fail' | 'pending'
  actualNote?: string
}

export interface UserProfile {
  id: string
  name: string
  email: string
  role: string
  authProvider: 'email' | 'github-demo' | 'demo'
  createdAt: string
  plan: 'Free tier'
}

export interface AppSettings {
  reducedMotion: boolean
  cardTilt: boolean
  compactCode: boolean
  simulateRateLimit: boolean
  githubTokenSaved: boolean
  geminiKeySaved: boolean
  llmModel: string
  embedModel: string
}
