import { useMemo, useState } from 'react'
import { ArrowRight, Bookmark, Search } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { useWorkspace } from '../context/WorkspaceContext'
import type { SavedCaseEntry } from '../types'

type FilterMode = 'all' | 'bookmarked' | 'verified' | 'open' | 'unsolved'

export function CasesLogPage() {
  const { savedCases, openCase, toggleBookmark, updateCaseStatus } = useWorkspace()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<FilterMode>('all')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return savedCases.filter((item) => {
      if (filter === 'bookmarked' && !item.bookmarked) return false
      if (filter === 'verified' && item.status !== 'verified') return false
      if (filter === 'open' && item.status !== 'open') return false
      if (filter === 'unsolved' && item.status !== 'unsolved') return false
      if (!q) return true
      return (
        item.caseId.toLowerCase().includes(q) ||
        item.file.toLowerCase().includes(q) ||
        item.repo.toLowerCase().includes(q) ||
        item.snippet.toLowerCase().includes(q) ||
        item.verdictPreview.toLowerCase().includes(q)
      )
    })
  }, [savedCases, query, filter])

  const filters: Array<{ id: FilterMode; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'bookmarked', label: 'Pinned' },
    { id: 'open', label: 'Open' },
    { id: 'verified', label: 'Verified' },
    { id: 'unsolved', label: 'No answer' },
  ]

  return (
    <AppShell
      title="Saved answers"
      subtitle={`${savedCases.length} total`}
    >
      <div className="space-y-6">
        {/* Controls */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-[380px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D8798]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by file, code, or answer..."
              aria-label="Search saved cases"
              className="h-10 w-full rounded-[4px] border border-[#2C3546] bg-[#171C24] pl-9 pr-3 text-[14px] text-[#F2EBDD] placeholder:text-[#7D8798] focus:border-[#FFB000] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {filters.map((f) => {
              const active = filter === f.id
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`rounded-[4px] border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] transition-colors ${
                    active
                      ? 'border-[#FFB000] bg-[#FFB000]/14 text-[#FFB000]'
                      : 'border-[#28303E] bg-[#171C24] text-[#9AA4B5] hover:text-[#F2EBDD]'
                  }`}
                >
                  {f.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Ledger Table */}
        <div className="overflow-hidden rounded-[6px] border border-[#28303E] bg-[#171C24]">
          {filtered.length === 0 ? (
            <div className="p-12 text-center">
              <p className="font-display text-[20px] text-[#F2EBDD]">Nothing found.</p>
              <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#8B94A3]">
                Try another filter
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#242C3A] bg-[#12161D] font-mono text-[11px] uppercase tracking-[0.06em] text-[#8B94A3]">
                    <th className="px-4 py-3 font-medium">ID</th>
                    <th className="px-4 py-3 font-medium">File & line</th>
                    <th className="px-4 py-3 font-medium">Short answer</th>
                    <th className="px-4 py-3 font-medium">Risk</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222936]">
                  {filtered.map((item) => (
                    <tr key={item.id} className="transition-colors hover:bg-[#1B222F]">
                      <td className="px-4 py-3.5 font-mono text-[12px] font-semibold text-[#F2EBDD]">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleBookmark(item.file, item.line, item.repo)}
                            aria-label={item.bookmarked ? 'Unpin case' : 'Pin case'}
                            className="text-[#6F798A] hover:text-[#FFB000]"
                          >
                            <Bookmark
                              className={`h-3.5 w-3.5 ${
                                item.bookmarked ? 'fill-[#FFB000] text-[#FFB000]' : ''
                              }`}
                            />
                          </button>
                          <span>#{item.caseId}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-mono text-[12px] text-[#F2EBDD]">
                          {item.file}:{item.line}
                        </p>
                        <p className="font-mono text-[11px] text-[#7D8798]">{item.repo}</p>
                      </td>
                      <td className="max-w-[300px] px-4 py-3.5">
                        <p className="truncate font-mono text-[11px] text-[#C6B98B]">
                          {item.snippet}
                        </p>
                        <p className="mt-0.5 truncate text-[13px] text-[#B3BBC9]">
                          {item.verdictPreview}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-block rounded-[2px] border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] ${
                            item.status === 'unsolved'
                              ? 'border-[#566074] text-[#9AA4B5]'
                              : item.riskLevel === 'high'
                                ? 'border-[#E5484D]/60 bg-[#E5484D]/10 text-[#F0787C]'
                                : item.riskLevel === 'medium'
                                  ? 'border-[#FFB000]/60 bg-[#FFB000]/10 text-[#FFB000]'
                                  : 'border-[#3DBE7A]/60 bg-[#3DBE7A]/10 text-[#3DBE7A]'
                          }`}
                        >
                          {item.status === 'unsolved' ? 'none' : item.riskLevel}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          aria-label={`Status for case ${item.caseId}`}
                          value={item.status}
                          onChange={(e) =>
                            updateCaseStatus(item.id, e.target.value as SavedCaseEntry['status'])
                          }
                          className="rounded-[3px] border border-[#323C4D] bg-[#0E1116] px-2 py-1 font-mono text-[11px] text-[#F2EBDD] focus:border-[#FFB000] focus:outline-none"
                        >
                          <option value="open">open</option>
                          <option value="verified">verified</option>
                          <option value="unsolved">unsolved</option>
                        </select>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => openCase(item.file, item.line, item.repo)}
                          className="inline-flex items-center gap-1 rounded-[4px] border border-[#323C4D] bg-[#0E1116] px-3 py-1.5 font-mono text-[11px] text-[#F2EBDD] hover:border-[#FFB000]/70 hover:text-[#FFB000]"
                        >
                          <span>Open</span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  )
}
