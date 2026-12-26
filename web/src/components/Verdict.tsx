import { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { ChevronDown, ChevronUp, ShieldAlert, CheckCircle2, HelpCircle } from 'lucide-react'
import type { EvidenceItem, InvestigationCase } from '../types'
import { RiskStamp } from './RiskStamp'

interface VerdictProps {
  investigation: InvestigationCase
  activeEvidenceId: string | null
  onCitationHover: (id: string | null) => void
  onCitationSelect: (id: string) => void
  registerCardRef: (el: HTMLElement | null) => void
}

const CONFIDENCE_LABELS = {
  high: { text: 'VERY SURE', tone: 'text-[#1D7445] border-[#2B9A5F]/45 bg-[#3DBE7A]/12' },
  medium: { text: 'LIKELY', tone: 'text-[#8F5A00] border-[#B87400]/45 bg-[#FFB000]/15' },
  none: { text: 'NOT SURE', tone: 'text-[#4E5563] border-[#666F80]/45 bg-[#E0DCD2]' },
}

export function Verdict({
  investigation,
  activeEvidenceId,
  onCitationHover,
  onCitationSelect,
  registerCardRef,
}: VerdictProps) {
  const [showDetails, setShowDetails] = useState(false)
  const evidenceDelay = investigation.evidence.length * 0.08 + 0.14
  const conf = CONFIDENCE_LABELS[investigation.confidence]

  const citedItems: EvidenceItem[] = investigation.citations
    .map((id) => investigation.evidence.find((e) => e.id === id))
    .filter((item): item is EvidenceItem => Boolean(item))

  const tested = investigation.risk.tests.some((t) => t.coversLine)

  return (
    <motion.article
      ref={registerCardRef}
      key={`verdict-${investigation.caseId}-${investigation.question ?? ''}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: evidenceDelay, ease: [0.22, 1, 0.36, 1] }}
      className={`paper-card relative border p-5 text-left ${
        investigation.unsolved
          ? 'border-[#505868] bg-[#262C37] text-[#E6EAF0]'
          : 'border-[#CFC5AF] bg-[#F2EBDD] text-[#16181D]'
      }`}
    >
      {/* Card header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span
          className={`font-mono text-[11px] font-semibold uppercase tracking-[0.1em] ${
            investigation.unsolved ? 'text-[#9AA4B5]' : 'text-[#5C574C]'
          }`}
        >
          Case {investigation.caseId} · {investigation.file}:{investigation.line}
        </span>

        <span
          className={`rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.06em] ${
            investigation.unsolved
              ? 'border-[#5A6475] bg-[#1C212A] text-[#C2C9D6]'
              : conf.tone
          }`}
        >
          {conf.text}
        </span>
      </div>

      {/* Asked question shown as a typed case note, not a chat bubble */}
      {investigation.question && (
        <div
          className={`mb-3 border-l-2 border-[#FFB000] pl-3 text-[13px] italic ${
            investigation.unsolved ? 'text-[#C2C9D6]' : 'text-[#4D483F]'
          }`}
        >
          “{investigation.question}”
        </div>
      )}

      {/* Main verdict copy */}
      <p
        className={`font-display text-[20px] font-medium leading-[1.35] tracking-[-0.01em] ${
          investigation.unsolved ? 'text-[#F0F2F6]' : 'text-[#16181D]'
        }`}
      >
        {investigation.verdict}
      </p>

      {/* Citation chips */}
      {citedItems.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[#666156]">
            Proof
          </span>
          {citedItems.map((item) => {
            const isActive = activeEvidenceId === item.id
            return (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => onCitationHover(item.id)}
                onMouseLeave={() => onCitationHover(null)}
                onFocus={() => onCitationHover(item.id)}
                onBlur={() => onCitationHover(null)}
                onClick={() => onCitationSelect(item.id)}
                className={`rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'border-[#FFB000] bg-[#FFB000] text-[#1A1200]'
                    : 'border-[#16181D]/20 bg-[#E6DEC9] text-[#16181D] hover:border-[#FFB000] hover:bg-[#FFB000]/25'
                }`}
              >
                {item.ref}
              </button>
            )
          })}
        </div>
      )}

      {/* Risk Stamp */}
      <div
        className={`mt-5 border-t pt-4 ${
          investigation.unsolved ? 'border-[#3A4252]' : 'border-[#16181D]/12'
        }`}
      >
        {investigation.unsolved ? (
          <div className="flex items-center gap-2 font-mono text-[12px] text-[#B8C0CE]">
            <HelpCircle className="h-4 w-4 shrink-0 text-[#8B94A3]" aria-hidden="true" />
            <span>No proof found · double-check before deleting.</span>
          </div>
        ) : (
          <RiskStamp
            level={investigation.risk.level}
            score={investigation.risk.score}
            delay={evidenceDelay + 0.14}
          />
        )}
      </div>

      {/* Expandable callers and tests */}
      <div className="mt-4">
        <button
          type="button"
          aria-expanded={showDetails}
          onClick={() => setShowDetails((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 font-mono text-[12px] font-medium underline decoration-dotted underline-offset-4 transition-colors ${
            investigation.unsolved
              ? 'text-[#C2C9D6] hover:text-[#FFB000]'
              : 'text-[#3D3932] hover:text-[#16181D]'
          }`}
        >
          {showDetails ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{showDetails ? 'Hide usage & tests' : 'Show where it is used & tests'}</span>
        </button>

        <AnimatePresence initial={false}>
          {showDetails && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div
                className={`mt-3 space-y-3 rounded-[2px] border p-3 text-[12px] ${
                  investigation.unsolved
                    ? 'border-[#3D4556] bg-[#1D222C] text-[#C8CFD9]'
                    : 'border-[#16181D]/15 bg-[#E9E0CE] text-[#2B2822]'
                }`}
              >
                {/* Score breakdown matching risk.py formula */}
                <div className="flex flex-wrap gap-x-4 gap-y-1 border-b border-current/10 pb-2 font-mono text-[11px]">
                  <span className="inline-flex items-center gap-1">
                    {investigation.risk.bugLinked ? (
                      <ShieldAlert className="h-3.5 w-3.5 text-[#E5484D]" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#2B9A5F]" aria-hidden="true" />
                    )}
                    Bug fix: {investigation.risk.bugLinked ? '+40' : '0'}
                  </span>
                  <span>
                    Used in {investigation.risk.callers.length} places: +
                    {6 * Math.min(investigation.risk.callers.length, 5)}
                  </span>
                  <span>No test: {tested ? '0' : '+30'}</span>
                </div>

                {/* Callers */}
                <div>
                  <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.08em] opacity-75">
                    Places that use this (estimate)
                  </p>
                  {investigation.risk.callers.length === 0 ? (
                    <p className="font-mono text-[11px] opacity-70">No other places found.</p>
                  ) : (
                    <ul className="space-y-1 font-mono text-[11px]">
                      {investigation.risk.callers.map((caller) => (
                        <li key={`${caller.file}:${caller.line}`} className="flex justify-between gap-2">
                          <span className="truncate font-medium">{caller.name}()</span>
                          <span className="shrink-0 opacity-75">
                            {caller.file}:{caller.line}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Tests */}
                <div>
                  <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.08em] opacity-75">
                    Related tests
                  </p>
                  {investigation.risk.tests.length === 0 ? (
                    <p className="font-mono text-[11px] opacity-70">No tests reference this line.</p>
                  ) : (
                    <ul className="space-y-1 font-mono text-[11px]">
                      {investigation.risk.tests.map((test) => (
                        <li key={test.name} className="flex items-center justify-between gap-2">
                          <span className="truncate">{test.name}</span>
                          <span
                            className={`shrink-0 rounded-[2px] px-1.5 py-0.5 text-[10px] ${
                              test.coversLine
                                ? 'bg-[#3DBE7A]/20 text-[#1D7445]'
                                : 'bg-[#E5484D]/15 text-[#B42A30]'
                            }`}
                          >
                            {test.coversLine ? 'covers line' : 'does not cover'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <p className="pt-1 text-[11px] leading-[1.4] opacity-75">
                  {investigation.risk.note}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.article>
  )
}
