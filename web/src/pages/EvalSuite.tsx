import { useMemo, useState } from 'react'
import { CheckCircle2, Clock, Loader2, Play, XCircle } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { useWorkspace } from '../context/WorkspaceContext'
import type { EvalQuestion } from '../types'

type EvalFilter = 'all' | EvalQuestion['category']

export function EvalSuitePage() {
  const { evalQuestions, evalRunning, runEvalSuite, openCase } = useWorkspace()
  const [category, setCategory] = useState<EvalFilter>('all')

  const stats = useMemo(() => {
    const pass = evalQuestions.filter((q) => q.lastResult === 'pass').length
    const fail = evalQuestions.filter((q) => q.lastResult === 'fail').length
    const pending = evalQuestions.filter((q) => q.lastResult === 'pending').length
    return {
      pass,
      fail,
      pending,
      pct: Math.round((pass / evalQuestions.length) * 100),
    }
  }, [evalQuestions])

  const filtered = useMemo(
    () =>
      category === 'all'
        ? evalQuestions
        : evalQuestions.filter((q) => q.category === category),
    [evalQuestions, category],
  )

  return (
    <AppShell
      title="Accuracy tests"
      subtitle="30 known checks"
      rightSlot={
        <button
          type="button"
          onClick={runEvalSuite}
          disabled={evalRunning}
          className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#FFB000] px-3.5 py-1.5 text-[13px] font-semibold text-[#1A1200] hover:bg-[#FFC133] disabled:opacity-60"
        >
          {evalRunning ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{evalRunning ? 'Running...' : 'Run 30 tests'}</span>
        </button>
      }
    >
      <div className="space-y-6">
        {/* Accuracy Summary */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-[6px] border border-[#28303E] bg-[#171C24] p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8B94A3]">
              Accuracy
            </p>
            <p className="mt-2 font-display text-[32px] font-semibold leading-none text-[#3DBE7A]">
              {stats.pct}%
            </p>
            <span className="mt-2 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#7D8798]">
              Goal ≥ 85%
            </span>
          </div>
          <div className="rounded-[6px] border border-[#28303E] bg-[#171C24] p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8B94A3]">
              Passed
            </p>
            <p className="mt-2 font-display text-[32px] font-semibold leading-none text-[#F2EBDD]">
              {stats.pass}
            </p>
          </div>
          <div className="rounded-[6px] border border-[#28303E] bg-[#171C24] p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8B94A3]">
              Failed
            </p>
            <p className="mt-2 font-display text-[32px] font-semibold leading-none text-[#E5484D]">
              {stats.fail}
            </p>
          </div>
          <div className="rounded-[6px] border border-[#28303E] bg-[#171C24] p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8B94A3]">
              Pending
            </p>
            <p className="mt-2 font-display text-[32px] font-semibold leading-none text-[#FFB000]">
              {stats.pending}
            </p>
          </div>
        </section>

        {/* Category Filter */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'why', 'citation', 'unsolved', 'risk', 'zombie'] as EvalFilter[]).map((cat) => {
            const active = category === cat
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-[4px] border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] ${
                  active
                    ? 'border-[#FFB000] bg-[#FFB000]/14 text-[#FFB000]'
                    : 'border-[#28303E] bg-[#171C24] text-[#9AA4B5] hover:text-[#F2EBDD]'
                }`}
              >
                {cat}
              </button>
            )
          })}
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-[6px] border border-[#28303E] bg-[#171C24]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#242C3A] bg-[#12161D] font-mono text-[11px] uppercase tracking-[0.06em] text-[#8B94A3]">
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Question & right answer</th>
                  <th className="px-4 py-3 font-medium">Expected</th>
                  <th className="px-4 py-3 font-medium">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222936]">
                {filtered.map((q) => (
                  <tr
                    key={q.id}
                    onClick={() => openCase(q.file, q.line, q.repo)}
                    className="cursor-pointer transition-colors hover:bg-[#1B222F]"
                  >
                    <td className="px-4 py-3 font-mono text-[12px] text-[#8B94A3]">{q.id}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-[2px] border border-[#323C4D] bg-[#0E1116] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[#C8CDD6]">
                        {q.category}
                      </span>
                    </td>
                    <td className="max-w-[380px] px-4 py-3">
                      <p className="font-medium text-[#F2EBDD]">{q.prompt}</p>
                      <p className="mt-0.5 text-[12px] text-[#8B94A3]">{q.groundTruth}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#B3BBC9]">
                      <div>conf: {q.expectedConfidence}</div>
                      <div>cite: {q.expectedCitation ?? 'none'}</div>
                    </td>
                    <td className="px-4 py-3">
                      {q.lastResult === 'pass' ? (
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-[#3DBE7A]">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          pass
                        </span>
                      ) : q.lastResult === 'fail' ? (
                        <div>
                          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-[#E5484D]">
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            fail
                          </span>
                          {q.actualNote && (
                            <p className="mt-0.5 text-[11px] text-[#F0787C]">{q.actualNote}</p>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase text-[#FFB000]">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          pending
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
