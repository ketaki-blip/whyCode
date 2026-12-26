import { useEffect, useRef } from 'react'
import { motion } from 'motion/react'
import { FileCode2 } from 'lucide-react'
import type { RepoFile } from '../types'

interface CodeViewProps {
  file: RepoFile
  selectedLine: number | null
  annotatedLines: number[]
  onSelectLine: (line: number) => void
  onClearSelection: () => void
  registerLineRef: (line: number, el: HTMLButtonElement | null) => void
  registerViewportRef: (el: HTMLDivElement | null) => void
  onScroll: () => void
}

const PY_KEYWORDS = new Set([
  'import',
  'from',
  'def',
  'return',
  'if',
  'else',
  'elif',
  'for',
  'in',
  'try',
  'except',
  'raise',
  'class',
  'or',
  'and',
  'not',
  'True',
  'False',
  'None',
  'as',
])

function renderPythonLine(line: string) {
  if (!line) return <span>&nbsp;</span>

  const trimmed = line.trimStart()
  if (trimmed.startsWith('#')) {
    return <span className="text-[#6F7A8C] italic">{line}</span>
  }

  // Lightweight tokenizer so there are no heavy deps and colors stay restrained.
  const tokens: Array<{ text: string; className?: string }> = []
  const regex =
    /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#.*|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, match.index), className: 'text-[#C8CDD6]' })
    }
    const word = match[0]
    if (word.startsWith('#')) {
      tokens.push({ text: word, className: 'text-[#6F7A8C] italic' })
    } else if (word.startsWith('"') || word.startsWith("'")) {
      tokens.push({ text: word, className: 'text-[#C6B98B]' })
    } else if (/^\d/.test(word)) {
      tokens.push({ text: word, className: 'text-[#E3A66C]' })
    } else if (PY_KEYWORDS.has(word)) {
      tokens.push({ text: word, className: 'text-[#9DB4CC]' })
    } else if (line[match.index + word.length] === '(') {
      tokens.push({ text: word, className: 'text-[#EAE4D7]' })
    } else {
      tokens.push({ text: word, className: 'text-[#D6DAE2]' })
    }
    lastIndex = match.index + word.length
  }

  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), className: 'text-[#C8CDD6]' })
  }

  return tokens.map((tok, i) => (
    <span key={i} className={tok.className}>
      {tok.text}
    </span>
  ))
}

export function CodeView({
  file,
  selectedLine,
  annotatedLines,
  onSelectLine,
  onClearSelection,
  registerLineRef,
  registerViewportRef,
  onScroll,
}: CodeViewProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const lineRefs = useRef<Record<number, HTMLButtonElement | null>>({})
  const hasScrolledFileRef = useRef<string | null>(null)

  useEffect(() => {
    if (selectedLine == null) return
    const isNewFile = hasScrolledFileRef.current !== file.path
    hasScrolledFileRef.current = file.path
    const el = lineRefs.current[selectedLine]
    if (!el || !viewportRef.current) return

    el.scrollIntoView({
      block: isNewFile ? 'center' : 'nearest',
      behavior: isNewFile ? 'auto' : 'smooth',
    })
  }, [file.path, selectedLine])

  const handleKeyDown = (e: React.KeyboardEvent, lineNum: number) => {
    if (e.key === 'ArrowDown' && lineNum < file.lines.length) {
      e.preventDefault()
      lineRefs.current[lineNum + 1]?.focus()
    } else if (e.key === 'ArrowUp' && lineNum > 1) {
      e.preventDefault()
      lineRefs.current[lineNum - 1]?.focus()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onClearSelection()
    }
  }

  const annotatedSet = new Set(annotatedLines)

  return (
    <section
      aria-label={`Code viewer for ${file.path}`}
      className="flex h-full min-h-[420px] flex-col overflow-hidden rounded-[6px] border border-[#28303E] bg-[#171C24]"
    >
      {/* Panel Header */}
      <header className="flex shrink-0 items-center justify-between border-b border-[#28303E] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <FileCode2 className="h-4 w-4 shrink-0 text-[#8B94A3]" aria-hidden="true" />
          <h2 className="truncate font-mono text-[13px] font-medium text-[#F2EBDD]">
            {file.path}
          </h2>
        </div>
        <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.08em] text-[#8B94A3]">
          {selectedLine ? `Line ${selectedLine}` : `${file.lines.length} lines`}
        </span>
      </header>

      {/* Subtle hint row */}
      <div className="flex shrink-0 items-center justify-between border-b border-[#222936] bg-[#141820] px-4 py-2 text-[12px] text-[#8B94A3]">
        <span>{file.summary}</span>
        <span className="hidden items-center gap-1.5 font-mono text-[11px] sm:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-[#FFB000]" aria-hidden="true" />
          has answer
        </span>
      </div>

      {/* Scrollable Code Lines */}
      <div
        ref={(el) => {
          viewportRef.current = el
          registerViewportRef(el)
        }}
        onScroll={onScroll}
        className="code-scroll relative flex-1 overflow-y-auto overflow-x-auto py-3"
      >
        <div role="listbox" aria-label="Selectable code lines" className="min-w-max px-0">
          {file.lines.map((text, idx) => {
            const lineNum = idx + 1
            const isSelected = selectedLine === lineNum
            const hasCase = annotatedSet.has(lineNum)

            return (
              <button
                key={`${file.path}-${lineNum}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                aria-label={`Line ${lineNum}: ${text.trim() || 'blank line'}${hasCase ? ' (has linked evidence)' : ''}`}
                ref={(el) => {
                  lineRefs.current[lineNum] = el
                  registerLineRef(lineNum, el)
                }}
                onClick={() => onSelectLine(lineNum)}
                onKeyDown={(e) => handleKeyDown(e, lineNum)}
                className={`group relative flex w-full items-stretch text-left font-mono text-[13px] leading-[26px] transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#FFB000] ${
                  isSelected ? 'text-[#F2EBDD]' : 'hover:bg-[#1E2532]'
                }`}
              >
                {/* Amber highlighter sweep left to right, 200ms */}
                {isSelected && (
                  <motion.span
                    key={`hl-${file.path}-${lineNum}`}
                    aria-hidden="true"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    style={{ transformOrigin: 'left center' }}
                    className="pointer-events-none absolute inset-0 border-y border-[#FFB000]/55 bg-[#FFB000]/16"
                  />
                )}

                {/* Left accent bar when selected */}
                <span
                  aria-hidden="true"
                  className={`relative z-10 w-[3px] shrink-0 transition-colors ${
                    isSelected ? 'bg-[#FFB000]' : 'bg-transparent group-hover:bg-[#8B94A3]/30'
                  }`}
                />

                {/* Line number */}
                <span
                  className={`relative z-10 w-10 shrink-0 select-none pr-3 text-right tabular-nums ${
                    isSelected ? 'text-[#FFB000] font-medium' : 'text-[#5C6676]'
                  }`}
                >
                  {lineNum}
                </span>

                {/* Evidence dot */}
                <span className="relative z-10 flex w-4 shrink-0 items-center justify-center">
                  {hasCase && (
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSelected
                          ? 'bg-[#FFB000]'
                          : 'bg-[#FFB000]/65 group-hover:bg-[#FFB000]'
                      }`}
                    />
                  )}
                </span>

                {/* Code content */}
                <span
                  className={`relative z-10 flex-1 whitespace-pre pr-6 ${
                    isSelected ? 'font-medium [&>span]:text-[#FFF6E0]' : ''
                  }`}
                >
                  {renderPythonLine(text)}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Footer note */}
      <footer className="flex shrink-0 items-center justify-between border-t border-[#28303E] px-4 py-2 font-mono text-[11px] text-[#8B94A3]">
        <span>Use ↑ ↓ Enter to pick a line</span>
        <span>{selectedLine ? 'Esc to clear' : 'Click any line'}</span>
      </footer>
    </section>
  )
}
