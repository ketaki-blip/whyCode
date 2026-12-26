import { useMemo, useState } from 'react'
import { ArrowRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { RiskStamp } from '../components/RiskStamp'
import { useWorkspace } from '../context/WorkspaceContext'
import type { ZombieItem } from '../types'

type ZombieFilter = 'all' | ZombieItem['status']

export function ZombieCodePage() {
  const { zombies, updateZombieStatus, openCase } = useWorkspace()
  const [filter, setFilter] = useState<ZombieFilter>('all')

  const filtered = useMemo(
    () => zombies.filter((z) => (filter === 'all' ? true : z.status === filter)),
    [zombies, filter],
  )

  const counts = {
    all: zombies.length,
    flagged: zombies.filter((z) => z.status === 'flagged').length,
    reviewed: zombies.filter((z) => z.status === 'reviewed').length,
    dismissed: zombies.filter((z) => z.status === 'dismissed').length,
  }

  return (
    <AppShell
      title="Old code check"
      subtitle={`${counts.flagged} flagged`}
    >
      <div className="space-y-6">
        {/* Status filters */}
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'flagged', 'reviewed', 'dismissed'] as ZombieFilter[]).map((key) => {
            const active = filter === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-[4px] border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] transition-colors ${
                  active
                    ? 'border-[#FFB000] bg-[#FFB000]/14 text-[#FFB000]'
                    : 'border-[#28303E] bg-[#171C24] text-[#9AA4B5] hover:text-[#F2EBDD]'
                }`}
              >
                {key} ({counts[key]})
              </button>
            )
          })}
        </div>

        {/* Zombie cards grid */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="paper-card flex flex-col justify-between border border-[#CFC5AF] p-5"
            >
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[12px] font-semibold text-[#16181D]">
                    {item.repo} · {item.file}:{item.line}
                  </span>
                  <span
                    className={`rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] ${
                      item.status === 'flagged'
                        ? 'border-[#B87400]/50 bg-[#FFB000]/20 text-[#7A4D00]'
                        : item.status === 'reviewed'
                          ? 'border-[#2B9A5F]/50 bg-[#3DBE7A]/15 text-[#1D7445]'
                          : 'border-[#666F80]/50 bg-[#E0DCD2] text-[#4E5563]'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                <pre className="overflow-x-auto rounded-[2px] border border-[#16181D]/15 bg-[#171C24] p-3 font-mono text-[12px] leading-[1.55] text-[#F2EBDD]">
                  {item.commentOrCode}
                </pre>

                <div className="mt-3 flex flex-wrap items-baseline gap-2">
                  <span className="rounded-[2px] border border-[#16181D]/20 bg-[#E6DEC9] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#16181D]">
                    {item.linkedIssue} · CLOSED {item.closedDate}
                  </span>
                  <span className="text-[13px] font-medium text-[#2A2620]">{item.issueTitle}</span>
                </div>

                <p className="mt-2 text-[13px] leading-[1.45] text-[#4A463E]">{item.reason}</p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#16181D]/12 pt-4">
                <RiskStamp level={item.riskLevel} score={item.riskScore} delay={0} />

                <div className="flex flex-wrap items-center gap-2">
                  {item.status === 'flagged' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => updateZombieStatus(item.id, 'reviewed')}
                        className="inline-flex items-center gap-1 rounded-[3px] border border-[#16181D]/25 px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#16181D] hover:bg-[#E6DEC9]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reviewed</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => updateZombieStatus(item.id, 'dismissed')}
                        className="inline-flex items-center gap-1 rounded-[3px] border border-[#16181D]/20 px-2.5 py-1.5 font-mono text-[11px] text-[#565248] hover:bg-[#E6DEC9]"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Dismiss</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => updateZombieStatus(item.id, 'flagged')}
                      className="inline-flex items-center gap-1 rounded-[3px] border border-[#16181D]/25 px-2.5 py-1.5 font-mono text-[11px] text-[#4A463E] hover:bg-[#E6DEC9]"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Re-flag</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => openCase(item.file, item.line, item.repo)}
                    className="inline-flex items-center gap-1 rounded-[3px] bg-[#16181D] px-3 py-1.5 font-mono text-[11px] font-medium text-[#F2EBDD] hover:bg-[#2A2F3A]"
                  >
                    <span>Inspect</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </AppShell>
  )
}
