import { useState } from 'react'
import { motion } from 'motion/react'
import { ArrowRight, ExternalLink, GitCommitHorizontal } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { useWorkspace } from '../context/WorkspaceContext'
import { LINE_TIMELINES } from '../data/seedData'
import { playClick } from '../utils/sound'

const STAGE_LABEL = {
  created: 'CREATED',
  changed: 'CHANGED',
  fixed: 'FIXED',
  last_touched: 'LAST TOUCHED',
}

export function TimelinePage() {
  const { activeFilePath, activeLine, openCase } = useWorkspace()

  const initialKey = `${activeFilePath}:${activeLine ?? 42}`
  const defaultIdx = Math.max(
    0,
    LINE_TIMELINES.findIndex((t) => t.key === initialKey),
  )

  const [selectedTimelineKey, setSelectedTimelineKey] = useState(
    LINE_TIMELINES[defaultIdx].key,
  )
  const timeline =
    LINE_TIMELINES.find((t) => t.key === selectedTimelineKey) ?? LINE_TIMELINES[0]

  const [stepIndex, setStepIndex] = useState(timeline.entries.length - 1)
  const safeIndex = Math.min(stepIndex, timeline.entries.length - 1)
  const current = timeline.entries[safeIndex]

  const handleSelectTimeline = (key: string) => {
    playClick()
    const next = LINE_TIMELINES.find((t) => t.key === key)
    setSelectedTimelineKey(key)
    setStepIndex(next ? next.entries.length - 1 : 0)
  }

  return (
    <AppShell
      title="Line history"
      subtitle={`${timeline.file}:${timeline.line}`}
      rightSlot={
        <button
          type="button"
          onClick={() => openCase(timeline.file, timeline.line, timeline.repo)}
          className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#FFB000] px-3 py-1.5 text-[13px] font-semibold text-[#1A1200] hover:bg-[#FFC133]"
        >
          <span>Explain code</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      }
    >
      <div className="space-y-6">
        {/* Line picker */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 font-mono text-[11px] uppercase tracking-[0.08em] text-[#8B94A3]">
            Pick a line:
          </span>
          {LINE_TIMELINES.map((tl) => {
            const active = tl.key === timeline.key
            return (
              <button
                key={tl.key}
                type="button"
                onClick={() => handleSelectTimeline(tl.key)}
                className={`rounded-[4px] border px-3 py-1.5 font-mono text-[12px] transition-colors ${
                  active
                    ? 'border-[#FFB000] bg-[#FFB000]/14 text-[#FFB000]'
                    : 'border-[#28303E] bg-[#171C24] text-[#A2ABB9] hover:text-[#F2EBDD]'
                }`}
              >
                {tl.file}:{tl.line} · {tl.label}
              </button>
            )
          })}
        </div>

        {/* Horizontal Commit Rail + Slider */}
        <section
          aria-label="Commit history rail"
          className="evidence-dot-grid rounded-[6px] border border-[#28303E] p-6 sm:p-8"
        >
          <div className="mb-8 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-[26px] font-medium text-[#F2EBDD]">
              <span className="font-mono text-[20px] text-[#FFB000]">{timeline.label}</span>
            </h2>
            <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#8B94A3]">
              {safeIndex + 1} / {timeline.entries.length}
            </span>
          </div>

          {/* Rail Nodes */}
          <div className="relative mb-6">
            <div
              aria-hidden="true"
              className="absolute left-4 right-4 top-5 h-[2px] bg-[#303A4B]"
            />
            <div
              aria-hidden="true"
              className="absolute left-4 top-5 h-[2px] bg-[#FFB000] transition-all duration-300"
              style={{
                width:
                  timeline.entries.length <= 1
                    ? '0%'
                    : `calc((100% - 2rem) * ${safeIndex / (timeline.entries.length - 1)})`,
              }}
            />

            <div className="relative grid gap-4" style={{ gridTemplateColumns: `repeat(${timeline.entries.length}, minmax(0, 1fr))` }}>
              {timeline.entries.map((entry, idx) => {
                const isSelected = idx === safeIndex
                const isPast = idx <= safeIndex
                return (
                  <button
                    key={entry.sha}
                    type="button"
                    onClick={() => setStepIndex(idx)}
                    className="group flex flex-col items-start text-left focus-visible:outline-none sm:items-center sm:text-center"
                  >
                    <span
                      className={`mb-3 flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors ${
                        isSelected
                          ? 'border-[#FFB000] bg-[#FFB000] text-[#1A1200]'
                          : isPast
                            ? 'border-[#FFB000] bg-[#171C24] text-[#FFB000]'
                            : 'border-[#3A4457] bg-[#171C24] text-[#7D8798] group-hover:border-[#8B94A3]'
                      }`}
                    >
                      <GitCommitHorizontal className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[#FFB000]">
                      {STAGE_LABEL[entry.stage]}
                    </span>
                    <span className="mt-0.5 font-mono text-[12px] font-medium text-[#F2EBDD]">
                      {entry.shortSha}
                    </span>
                    <span className="mt-0.5 hidden font-mono text-[11px] text-[#8B94A3] sm:block">
                      {entry.date}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Range Slider */}
          <div className="px-2 pt-2">
            <input
              type="range"
              aria-label="Scrub commit timeline"
              min={0}
              max={timeline.entries.length - 1}
              step={1}
              value={safeIndex}
              onChange={(e) => {
                playClick()
                setStepIndex(Number(e.target.value))
              }}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#2E3849] accent-[#FFB000]"
            />
          </div>
        </section>

        {/* Snapshot + Commit Detail */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          {/* Code Snapshot */}
          <motion.section
            key={`snap-${current.sha}`}
            initial={{ opacity: 0.4, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden rounded-[6px] border border-[#28303E] bg-[#171C24]"
          >
            <header className="flex items-center justify-between border-b border-[#242C3A] px-4 py-3 font-mono text-[12px]">
              <span className="text-[#F2EBDD]">
                {timeline.file} @ {current.shortSha}
              </span>
              <span className="text-[#8B94A3]">{current.date}</span>
            </header>
            <div className="p-4 font-mono text-[13px] leading-[28px]">
              {current.codeSnapshot.map((lineText, idx) => {
                const ln = idx + 1
                const isTarget = ln === current.highlightLine
                return (
                  <div
                    key={ln}
                    className={`flex items-center rounded-[2px] px-2 ${
                      isTarget
                        ? 'border-l-2 border-[#FFB000] bg-[#FFB000]/16 text-[#FFF6E0]'
                        : 'text-[#C8CDD6]'
                    }`}
                  >
                    <span className="w-8 shrink-0 select-none text-[#647083]">{ln}</span>
                    <span className="whitespace-pre">{lineText}</span>
                  </div>
                )
              })}
            </div>
          </motion.section>

          {/* Commit Paper Card */}
          <motion.article
            key={`detail-${current.sha}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="paper-card border border-[#CFC5AF] p-6"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="rounded-[2px] border border-[#16181D]/25 bg-[#E6DEC9] px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.06em] text-[#16181D]">
                {STAGE_LABEL[current.stage]} · {current.shortSha}
              </span>
              <a
                href={current.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-[#565248] hover:text-[#16181D]"
              >
                <span>GitHub</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>

            <h3 className="font-display text-[21px] font-medium leading-snug text-[#16181D]">
              {current.message}
            </h3>
            <p className="mt-2.5 text-[14px] leading-[1.5] text-[#45413A]">
              {current.diffSummary}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {current.prRef && (
                <span className="rounded-[2px] border border-[#16181D]/20 bg-[#E6DEC9] px-2 py-0.5 font-mono text-[11px] font-medium text-[#16181D]">
                  {current.prRef}
                </span>
              )}
              {current.issueRef && (
                <span className="rounded-[2px] border border-[#16181D]/20 bg-[#E6DEC9] px-2 py-0.5 font-mono text-[11px] font-medium text-[#16181D]">
                  {current.issueRef}
                </span>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[#16181D]/12 pt-3 font-mono text-[11px] text-[#666156]">
              <span>Author: {current.author}</span>
              <span>{current.date}</span>
            </div>
          </motion.article>
        </div>
      </div>
    </AppShell>
  )
}
