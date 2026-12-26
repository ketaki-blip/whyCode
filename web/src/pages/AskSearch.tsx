import { useMemo, useState } from 'react'
import { AlertTriangle, ArrowRight, CircleDot, ExternalLink, GitCommitHorizontal, GitPullRequest, Search } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { useWorkspace } from '../context/WorkspaceContext'
import { VECTOR_DOCS } from '../data/seedData'
import type { VectorDoc } from '../types'

type ScopeFilter = 'all' | VectorDoc['kind']

const PRESET_QUERIES = [
  'Why do double charges happen?',
  '20 second server cutoff',
  'Old switches safe to remove',
  'Easier to search logs',
]

const KIND_ICON = {
  commit: GitCommitHorizontal,
  pr: GitPullRequest,
  issue: CircleDot,
}

export function AskSearchPage() {
  const { quotaUsed, quotaLimit, consumeQuota, settings, resetQuota, openCase } = useWorkspace()

  const [input, setInput] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('Why do double charges happen?')
  const [scope, setScope] = useState<ScopeFilter>('all')
  const [rateLimited, setRateLimited] = useState(false)

  const handleSearch = (raw: string) => {
    const q = raw.trim()
    if (!q) return
    const ok = consumeQuota()
    if (!ok) {
      setRateLimited(true)
      return
    }
    setRateLimited(false)
    setSubmittedQuery(q)
    setInput(q)
  }

  const results = useMemo(() => {
    const terms = submittedQuery
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length > 2)

    return VECTOR_DOCS.filter((doc) => (scope === 'all' ? true : doc.kind === scope))
      .map((doc) => {
        const haystack = `${doc.title} ${doc.body} ${doc.tags.join(' ')}`.toLowerCase()
        let hits = 0
        for (const term of terms) {
          if (haystack.includes(term)) hits += 1
        }
        const score = terms.length === 0 ? 0.5 : Math.min(0.96, 0.42 + (hits / terms.length) * 0.52)
        return { doc, score }
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
  }, [submittedQuery, scope])

  const showLimitState = rateLimited || settings.simulateRateLimit || quotaUsed >= quotaLimit

  return (
    <AppShell
      title="Search history"
      subtitle="Changes · Reviews · Issues"
      rightSlot={
        <span className="rounded-[4px] border border-[#2A3342] bg-[#171C24] px-2.5 py-1 font-mono text-[11px] tabular-nums text-[#9AA4B5]">
          Quota: <strong className={showLimitState ? 'text-[#E5484D]' : 'text-[#F2EBDD]'}>{quotaUsed}/{quotaLimit}</strong>
        </span>
      }
    >
      <div className="space-y-6">
        {/* Search Form — Detective query bar, NOT chat bubbles */}
        <section className="rounded-[6px] border border-[#28303E] bg-[#171C24] p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSearch(input)
            }}
            className="flex flex-col gap-2.5 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FFB000]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask anything about repo history..."
                aria-label="Vector search query"
                className="h-11 w-full rounded-[4px] border border-[#323C4D] bg-[#0E1116] pl-10 pr-4 text-[14px] text-[#F2EBDD] placeholder:text-[#768091] focus:border-[#FFB000] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[4px] bg-[#FFB000] px-5 text-[14px] font-semibold text-[#1A1200] hover:bg-[#FFC133]"
            >
              <span>Search</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.06em] text-[#7D8798]">
                Try:
              </span>
              {PRESET_QUERIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSearch(q)}
                  className="rounded-[3px] border border-[#2C3546] bg-[#12161D] px-2.5 py-1 text-[12px] text-[#A2ABB9] hover:border-[#FFB000]/60 hover:text-[#F2EBDD]"
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              {(['all', 'commit', 'pr', 'issue'] as ScopeFilter[]).map((k) => {
                const active = scope === k
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setScope(k)}
                    className={`rounded-[3px] border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] ${
                      active
                        ? 'border-[#FFB000] bg-[#FFB000]/14 text-[#FFB000]'
                        : 'border-[#2C3546] text-[#8B94A3] hover:text-[#F2EBDD]'
                    }`}
                  >
                    {k}
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {/* Rate Limit State (from PDF page 4 state table) */}
        {showLimitState && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-4 rounded-[6px] border border-[#E5484D]/50 bg-[#E5484D]/10 px-5 py-4"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E5484D]" aria-hidden="true" />
              <div>
                <p className="font-medium text-[#F2EBDD]">
                  The free AI limit is used up. Demo cases still work.
                </p>
                <p className="mt-0.5 text-[13px] text-[#C8CDD6]">
                  Live searches pause until your limit resets. You can still view all 3 built-in
                  examples.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openCase('retry.py', 42, 'acme/payments')}
                className="rounded-[4px] border border-[#F2EBDD]/30 px-3 py-1.5 font-mono text-[12px] text-[#F2EBDD] hover:bg-[#F2EBDD]/10"
              >
                Open demo case
              </button>
              <button
                type="button"
                onClick={() => {
                  resetQuota()
                  setRateLimited(false)
                }}
                className="rounded-[4px] bg-[#FFB000] px-3 py-1.5 font-mono text-[12px] font-semibold text-[#1A1200]"
              >
                Reset demo quota
              </button>
            </div>
          </div>
        )}

        {/* Ranked Evidence Matches */}
        <section className="evidence-dot-grid rounded-[6px] border border-[#28303E] p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-[20px] font-medium text-[#F2EBDD]">
              Top 5 matches for{' '}
              <span className="text-[#FFB000]">“{submittedQuery}”</span>
            </h2>
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8B94A3]">
                Clues · Not proof
              </span>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {results.map(({ doc, score }, idx) => {
              const Icon = KIND_ICON[doc.kind]
              return (
                <article
                  key={doc.id}
                  style={{
                    transform:
                      settings.cardTilt
                        ? `rotate(${idx % 2 === 0 ? '-0.3deg' : '0.3deg'})`
                        : 'none',
                  }}
                  className="paper-card border border-[#CFC5AF] p-4 transition-transform duration-150 hover:rotate-0"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-[2px] border border-[#16181D]/25 bg-[#E6DEC9] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#16181D]">
                        <Icon className="h-3 w-3" aria-hidden="true" />
                        {doc.kind} · {doc.ref}
                      </span>
                      <span className="rounded-[2px] border border-dashed border-[#565248]/50 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[#565248]">
                        related · {Math.round(score * 100)}% match
                      </span>
                    </div>

                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-[#565248] hover:text-[#16181D]"
                    >
                      <span>GitHub</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>

                  <h3 className="font-display text-[18px] font-medium text-[#16181D]">
                    {doc.title}
                  </h3>
                  <p className="mt-1 text-[13px] leading-[1.45] text-[#45413A]">{doc.body}</p>

                  <div className="mt-3 flex items-center justify-between border-t border-[#16181D]/10 pt-2 font-mono text-[11px] text-[#666156]">
                    <span>
                      {doc.author} · {doc.date}
                    </span>
                    <button
                      type="button"
                      onClick={() => openCase('retry.py', 42, doc.repo)}
                      className="font-medium text-[#16181D] underline decoration-dotted underline-offset-2 hover:text-[#8F5A00]"
                    >
                      Explain this line
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      </div>
    </AppShell>
  )
}
