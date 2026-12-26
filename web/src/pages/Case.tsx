import { useCallback, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { ArrowRight, Bookmark, GitCommitHorizontal } from 'lucide-react'
import { askFakeQuestion, getCaseForLine, getFile, listFeaturedCases } from '../api'
import { AppShell } from '../components/AppShell'
import { CodeView } from '../components/CodeView'
import { CommandBar } from '../components/CommandBar'
import { EvidenceCard, UnsolvedCard } from '../components/EvidenceCard'
import { Thread } from '../components/Thread'
import { Verdict } from '../components/Verdict'
import { useWorkspace } from '../context/WorkspaceContext'
import { playClick, playStamp } from '../utils/sound'
import type { InvestigationCase } from '../types'

type MobileTab = 'code' | 'evidence' | 'verdict'

export function CasePage() {
  const {
    activeRepoSlug,
    activeFilePath,
    activeLine,
    setActiveSelection,
    openTimeline,
    upsertSavedCase,
    toggleBookmark,
    isBookmarked,
    settings,
  } = useWorkspace()

  const featuredCases = useMemo(() => listFeaturedCases(), [])

  const [customCase, setCustomCase] = useState<InvestigationCase | null>(null)
  const [questionInput, setQuestionInput] = useState('')
  const [activeEvidenceId, setActiveEvidenceId] = useState<string | null>(null)
  const [lockedEvidenceId, setLockedEvidenceId] = useState<string | null>(null)
  const [mobileTab, setMobileTab] = useState<MobileTab>('code')
  const [layoutVersion, setLayoutVersion] = useState(0)

  const boardRef = useRef<HTMLDivElement | null>(null)
  const codeViewportRef = useRef<HTMLDivElement | null>(null)
  const lineElsRef = useRef<Record<number, HTMLButtonElement | null>>({})
  const evidenceElsRef = useRef<Record<string, HTMLElement | null>>({})
  const verdictElRef = useRef<HTMLElement | null>(null)

  const activeFile = useMemo(() => getFile(activeFilePath), [activeFilePath])

  const annotatedLines = useMemo(
    () =>
      featuredCases
        .filter((c) => c.file === activeFilePath && !c.unsolved)
        .map((c) => c.line),
    [featuredCases, activeFilePath],
  )

  const investigation = useMemo(() => {
    if (activeLine == null) return null
    if (
      customCase &&
      customCase.file === activeFilePath &&
      customCase.line === activeLine
    ) {
      return { ...customCase, repo: activeRepoSlug }
    }
    return { ...getCaseForLine(activeFilePath, activeLine), repo: activeRepoSlug }
  }, [customCase, activeFilePath, activeLine, activeRepoSlug])

  const bookmarked =
    activeLine != null && isBookmarked(activeFilePath, activeLine, activeRepoSlug)

  const effectiveActiveEvidence = lockedEvidenceId ?? activeEvidenceId

  const bumpLayout = useCallback(() => {
    setLayoutVersion((v) => v + 1)
  }, [])

  const handleSelectLine = useCallback(
    (line: number) => {
      playClick()
      setActiveSelection(activeFilePath, line)
      setCustomCase(null)
      setLockedEvidenceId(null)
      setActiveEvidenceId(null)
      setLayoutVersion((v) => v + 1)
      window.setTimeout(playStamp, 360)
      if (window.innerWidth < 1024) {
        setMobileTab('evidence')
      }
    },
    [activeFilePath, setActiveSelection],
  )

  const handleJumpToCase = useCallback(
    (nextFile: string, nextLine: number) => {
      playClick()
      lineElsRef.current = {}
      evidenceElsRef.current = {}
      setActiveSelection(nextFile, nextLine)
      setCustomCase(null)
      setLockedEvidenceId(null)
      setActiveEvidenceId(null)
      setLayoutVersion((v) => v + 1)
      window.setTimeout(playStamp, 360)
    },
    [setActiveSelection],
  )

  const handleClearSelection = useCallback(() => {
    setActiveSelection(activeFilePath, null)
    setCustomCase(null)
    setLockedEvidenceId(null)
    setActiveEvidenceId(null)
    setLayoutVersion((v) => v + 1)
  }, [activeFilePath, setActiveSelection])

  const handleAsk = useCallback(
    (rawQuestion: string) => {
      const trimmed = rawQuestion.trim()
      if (!trimmed || !investigation) return
      const next = askFakeQuestion(investigation, trimmed)
      setCustomCase(next)
      upsertSavedCase(next)
      setQuestionInput('')
      if (window.innerWidth < 1024) {
        setMobileTab('verdict')
      }
    },
    [investigation, upsertSavedCase],
  )

  const handleTogglePin = () => {
    if (!investigation) return
    if (bookmarked) {
      toggleBookmark(investigation.file, investigation.line, investigation.repo)
    } else {
      upsertSavedCase(investigation, { bookmark: true })
    }
  }

  const handleEvidenceSelect = useCallback((id: string) => {
    setLockedEvidenceId((prev) => (prev === id ? null : id))
  }, [])

  const registerLineRef = useCallback((line: number, el: HTMLButtonElement | null) => {
    lineElsRef.current[line] = el
  }, [])

  const registerViewportRef = useCallback((el: HTMLDivElement | null) => {
    codeViewportRef.current = el
  }, [])

  const registerEvidenceRef = useCallback((id: string, el: HTMLElement | null) => {
    evidenceElsRef.current[id] = el
  }, [])

  const registerVerdictRef = useCallback((el: HTMLElement | null) => {
    verdictElRef.current = el
  }, [])

  const redrawToken = investigation
    ? `${investigation.file}:${investigation.line}:${investigation.caseId}`
    : 'empty'

  const evidenceCount = investigation?.evidence.length ?? 0

  return (
    <AppShell
      fullBleed
      title={investigation ? `Answer #${investigation.caseId}` : 'Explain code'}
      subtitle={`${activeRepoSlug} / ${activeFilePath}`}
      rightSlot={
        investigation && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePin}
              aria-pressed={bookmarked}
              aria-label={bookmarked ? 'Unpin case from log' : 'Pin case to log'}
              className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                bookmarked
                  ? 'border-[#FFB000] bg-[#FFB000]/14 text-[#FFB000]'
                  : 'border-[#2A3342] bg-[#171C24] text-[#9AA4B5] hover:text-[#F2EBDD]'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-[#FFB000]' : ''}`} />
              <span className="hidden md:inline">{bookmarked ? 'Pinned' : 'Pin'}</span>
            </button>
            <button
              type="button"
              onClick={() => openTimeline(activeFilePath, investigation.line, activeRepoSlug)}
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#2A3342] bg-[#171C24] px-2.5 py-1.5 font-mono text-[11px] text-[#C8CDD6] hover:border-[#FFB000]/60 hover:text-[#F2EBDD]"
            >
              <GitCommitHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Timeline</span>
            </button>
          </div>
        )
      }
    >
      {/* Mobile Tabs (< lg) */}
      <nav
        aria-label="Investigation panels"
        className="sticky top-14 z-10 flex border-b border-[#222936] bg-[#13171E] lg:hidden"
      >
        {(
          [
            { id: 'code', label: 'Code' },
            {
              id: 'evidence',
              label:
                investigation == null
                  ? 'Proof'
                  : investigation.unsolved
                    ? 'Proof (0)'
                    : `Proof (${evidenceCount})`,
            },
            { id: 'verdict', label: 'Answer' },
          ] as Array<{ id: MobileTab; label: string }>
        ).map((tab) => {
          const active = mobileTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMobileTab(tab.id)}
              className={`relative flex-1 py-3 font-mono text-[12px] font-medium uppercase tracking-[0.06em] transition-colors ${
                active ? 'text-[#FFB000]' : 'text-[#8B94A3] hover:text-[#F2EBDD]'
              }`}
            >
              {tab.label}
              {active && (
                <motion.span
                  layoutId="mobile-tab-indicator"
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-[#FFB000]"
                />
              )}
            </button>
          )
        })}
      </nav>

      {/* Main Three-Panel Investigation Board */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-5 sm:px-6 lg:px-6 lg:py-5">
        <div
          ref={boardRef}
          className="relative grid flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.18fr)_minmax(0,0.92fr)_minmax(0,1fr)] lg:gap-9"
        >
          {/* SVG Thread overlay linking Code -> Evidence -> Verdict */}
          <Thread
            containerRef={boardRef}
            codeViewportRef={codeViewportRef}
            lineElsRef={lineElsRef}
            selectedLine={activeLine}
            evidenceItems={investigation && !investigation.unsolved ? investigation.evidence : []}
            evidenceEls={evidenceElsRef}
            verdictElRef={verdictElRef}
            activeEvidenceId={effectiveActiveEvidence}
            redrawToken={redrawToken}
            layoutVersion={layoutVersion}
          />

          {/* Panel 1: Code */}
          <div
            className={`relative z-10 min-w-0 lg:block lg:h-[calc(100vh-196px)] lg:min-h-[540px] lg:max-h-[780px] ${
              mobileTab === 'code' ? 'block' : 'hidden'
            }`}
          >
            <CodeView
              file={activeFile}
              selectedLine={activeLine}
              annotatedLines={annotatedLines}
              onSelectLine={handleSelectLine}
              onClearSelection={handleClearSelection}
              registerLineRef={registerLineRef}
              registerViewportRef={registerViewportRef}
              onScroll={bumpLayout}
            />
          </div>

          {/* Panel 2: Evidence Board */}
          <section
            aria-label="Evidence board"
            className={`evidence-dot-grid relative z-10 flex min-h-[420px] min-w-0 flex-col overflow-hidden rounded-[6px] border border-[#28303E] lg:flex lg:h-[calc(100vh-196px)] lg:min-h-[540px] lg:max-h-[780px] ${
              mobileTab === 'evidence' ? 'flex' : 'hidden'
            }`}
          >
            <header className="flex shrink-0 items-center justify-between border-b border-[#28303E]/90 bg-[#171C24]/95 px-4 py-3">
              <h2 className="font-display text-[20px] font-medium leading-none text-[#F2EBDD]">
                Proof
              </h2>
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8B94A3]">
                {investigation == null
                  ? 'Waiting'
                  : investigation.unsolved
                    ? 'None found'
                    : `${evidenceCount} ${evidenceCount === 1 ? 'link' : 'links'}`}
              </span>
            </header>

            <div
              onScroll={bumpLayout}
              className="board-scroll flex flex-1 flex-col justify-center overflow-y-auto p-5 lg:justify-start lg:p-6"
            >
              {investigation == null ? (
                <div className="my-auto py-12 text-center">
                  <p className="font-display text-[22px] text-[#F2EBDD]">
                    Click a line.
                  </p>
                  <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[#8B94A3]">
                    Amber dot = linked proof
                  </p>
                </div>
              ) : investigation.unsolved ? (
                <div className="my-auto">
                  <UnsolvedCard
                    searched={investigation.searched}
                    file={investigation.file}
                    line={investigation.line}
                  />
                </div>
              ) : (
                <div key={redrawToken} className="flex flex-col gap-6 pt-3 pb-2">
                  {investigation.evidence.map((item, idx) => (
                    <EvidenceCard
                      key={item.id}
                      item={item}
                      index={idx}
                      isActive={effectiveActiveEvidence === item.id}
                      isDimmed={Boolean(
                        effectiveActiveEvidence && effectiveActiveEvidence !== item.id,
                      )}
                      tiltEnabled={settings.cardTilt}
                      onHover={setActiveEvidenceId}
                      onSelect={handleEvidenceSelect}
                      registerRef={registerEvidenceRef}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Panel 3: Verdict */}
          <section
            aria-label="Verdict panel"
            className={`relative z-10 flex min-h-[420px] min-w-0 flex-col overflow-hidden rounded-[6px] border border-[#28303E] bg-[#171C24] lg:flex lg:h-[calc(100vh-196px)] lg:min-h-[540px] lg:max-h-[780px] ${
              mobileTab === 'verdict' ? 'flex' : 'hidden'
            }`}
          >
            <header className="flex shrink-0 items-center justify-between border-b border-[#28303E] px-4 py-3">
              <h2 className="font-display text-[20px] font-medium leading-none text-[#F2EBDD]">
                Answer
              </h2>
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8B94A3]">
                {investigation ? `#${investigation.caseId}` : 'Waiting'}
              </span>
            </header>

            <div
              onScroll={bumpLayout}
              className="board-scroll flex flex-1 flex-col overflow-y-auto p-5 lg:p-6"
            >
              {investigation == null ? (
                <div className="my-auto rounded-[2px] border border-dashed border-[#313A4B] bg-[#13171E] p-6 text-center">
                  <p className="font-display text-[20px] text-[#C8CDD6]">No answer yet</p>
                  <p className="mt-2 text-[14px] text-[#8B94A3]">
                    Click any line in <span className="font-mono text-[#F2EBDD]">{activeFilePath}</span>{' '}
                    to see why it exists.
                  </p>
                </div>
              ) : (
                <div className="pt-1 pb-2">
                  <Verdict
                    investigation={investigation}
                    activeEvidenceId={effectiveActiveEvidence}
                    onCitationHover={setActiveEvidenceId}
                    onCitationSelect={handleEvidenceSelect}
                    registerCardRef={registerVerdictRef}
                  />
                  {!investigation.unsolved && (
                    <p className="mt-4 font-mono text-[11px] leading-[1.45] text-[#8B94A3]">
                      {investigation.searched.note}
                    </p>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Bottom Prompt Bar */}
        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleAsk(questionInput)
            }}
            className="flex w-full max-w-[640px] items-center gap-2 rounded-[6px] border border-[#28303E] bg-[#171C24] p-1.5 pl-4 focus-within:border-[#FFB000]/70"
          >
            <input
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              disabled={!investigation}
              placeholder={
                investigation
                  ? `Ask about ${investigation.file}:${investigation.line} (e.g. "Is it safe to delete?")`
                  : 'Click a line, or type a question below the code'
              }
              aria-label="Ask a question about the selected line"
              className="min-w-0 flex-1 bg-transparent text-[14px] text-[#F2EBDD] placeholder:text-[#8B94A3] focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!investigation || !questionInput.trim()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-[4px] bg-[#FFB000] px-4 py-2 text-[14px] font-semibold text-[#1A1200] transition-colors hover:bg-[#FFC133] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Ask</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-[#8B94A3]">
            <span className="uppercase tracking-[0.06em]">Try:</span>
            {[
              { file: 'retry.py', line: 42, label: 'High risk · L42' },
              { file: 'retry.py', line: 36, label: 'Medium · L36' },
              { file: 'retry.py', line: 46, label: 'Low risk · L46' },
              { file: 'retry.py', line: 29, label: 'No answer · L29' },
            ].map((sample) => {
              const active = activeFilePath === sample.file && activeLine === sample.line
              return (
                <button
                  key={`${sample.file}:${sample.line}`}
                  type="button"
                  onClick={() => handleJumpToCase(sample.file, sample.line)}
                  className={`rounded-[4px] border px-2 py-1 transition-colors ${
                    active
                      ? 'border-[#FFB000] bg-[#FFB000]/14 text-[#FFB000]'
                      : 'border-[#28303E] bg-[#141820] text-[#9AA4B5] hover:border-[#495366] hover:text-[#F2EBDD]'
                  }`}
                >
                  {sample.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <CommandBar onJumpToCase={handleJumpToCase} onAskQuestion={handleAsk} />
    </AppShell>
  )
}
