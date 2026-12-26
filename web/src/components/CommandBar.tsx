import { useEffect } from 'react'
import { Command } from 'cmdk'
import {
  Archive,
  FileCode2,
  FlaskConical,
  GitCommitHorizontal,
  HelpCircle,
  LayoutDashboard,
  Search,
  Settings,
  Skull,
  X,
} from 'lucide-react'
import { listFeaturedCases, listFiles } from '../api'
import { useWorkspace } from '../context/WorkspaceContext'
import type { AppRoute } from '../types'

interface CommandBarProps {
  onJumpToCase?: (file: string, line: number) => void
  onAskQuestion?: (question: string) => void
}

const PRESET_QUESTIONS = [
  'Why is this line needed?',
  'Is it safe to delete this line?',
  'Who wrote this and when?',
]

const MODULE_LINKS: Array<{ id: AppRoute; label: string; Icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Home', Icon: LayoutDashboard },
  { id: 'case', label: 'Explain code', Icon: FileCode2 },
  { id: 'cases', label: 'Saved answers', Icon: Archive },
  { id: 'timeline', label: 'Line history', Icon: GitCommitHorizontal },
  { id: 'zombie', label: 'Old code check', Icon: Skull },
  { id: 'ask', label: 'Search history', Icon: Search },
  { id: 'eval', label: 'Accuracy tests (30)', Icon: FlaskConical },
  { id: 'settings', label: 'Settings & account', Icon: Settings },
]

export function CommandBar({ onJumpToCase, onAskQuestion }: CommandBarProps) {
  const { commandOpen, setCommandOpen, openCase, setRoute, route } = useWorkspace()
  const cases = listFeaturedCases()
  const files = listFiles()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandOpen(!commandOpen)
      } else if (e.key === 'Escape' && commandOpen) {
        setCommandOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [commandOpen, setCommandOpen])

  if (!commandOpen) return null

  const jumpCase = (file: string, line: number) => {
    if (route === 'case' && onJumpToCase) {
      onJumpToCase(file, line)
    } else {
      openCase(file, line)
    }
    setCommandOpen(false)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#080A0E]/80 px-4 pt-[12vh]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setCommandOpen(false)
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command bar"
        className="w-full max-w-[580px] overflow-hidden rounded-[6px] border border-[#323B4B] bg-[#171C24] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
      >
        <Command label="Jump to a module, file, or ask a question" className="w-full">
          <div className="flex items-center gap-3 border-b border-[#28303E] px-4 py-3">
            <Search className="h-4 w-4 shrink-0 text-[#FFB000]" aria-hidden="true" />
            <Command.Input
              autoFocus
              placeholder="Go to a page, file, or ask a question..."
              className="w-full bg-transparent text-[15px] text-[#F2EBDD] placeholder:text-[#8B94A3] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setCommandOpen(false)}
              aria-label="Close command bar"
              className="rounded-[4px] p-1 text-[#8B94A3] hover:bg-[#222936] hover:text-[#F2EBDD]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <Command.List className="max-h-[380px] overflow-y-auto p-2">
            <Command.Empty className="px-4 py-6 text-center text-[13px] text-[#8B94A3]">
              No matching module, case, or file.
            </Command.Empty>

            <Command.Group heading="Pages">
              {MODULE_LINKS.map((mod) => {
                const Icon = mod.Icon
                return (
                  <Command.Item
                    key={mod.id}
                    value={`module ${mod.label} ${mod.id}`}
                    onSelect={() => {
                      setRoute(mod.id)
                      setCommandOpen(false)
                    }}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[4px] px-3 py-2 text-[13px] text-[#DCE0E8]"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#8B94A3]" aria-hidden="true" />
                    <span>{mod.label}</span>
                  </Command.Item>
                )
              })}
            </Command.Group>

            <Command.Group heading="Examples & saved answers">
              {cases.map((c) => (
                <Command.Item
                  key={`${c.file}:${c.line}`}
                  value={`${c.file} ${c.line} ${c.caseId} ${c.codeSnippet} ${c.unsolved ? 'unsolved' : c.risk.level}`}
                  onSelect={() => jumpCase(c.file, c.line)}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-[4px] px-3 py-2 text-[13px] text-[#DCE0E8]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FileCode2 className="h-4 w-4 shrink-0 text-[#FFB000]" aria-hidden="true" />
                    <span className="truncate font-mono text-[12px] text-[#F2EBDD]">
                      {c.file}:{c.line}
                    </span>
                    <span className="truncate text-[#8B94A3]">{c.codeSnippet}</span>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.06em] text-[#8B94A3]">
                    {c.unsolved ? 'unsolved' : `case ${c.caseId}`}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group heading="Files">
              {files.map((f) => (
                <Command.Item
                  key={f.path}
                  value={`file ${f.path} ${f.summary}`}
                  onSelect={() => jumpCase(f.path, f.defaultLine)}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-[4px] px-3 py-2 text-[13px] text-[#DCE0E8]"
                >
                  <span className="font-mono text-[12px] text-[#F2EBDD]">{f.path}</span>
                  <span className="truncate text-[12px] text-[#8B94A3]">{f.summary}</span>
                </Command.Item>
              ))}
            </Command.Group>

            {route === 'case' && onAskQuestion && (
              <Command.Group heading="Ask about current line">
                {PRESET_QUESTIONS.map((q) => (
                  <Command.Item
                    key={q}
                    value={`ask ${q}`}
                    onSelect={() => {
                      onAskQuestion(q)
                      setCommandOpen(false)
                    }}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[4px] px-3 py-2 text-[13px] text-[#DCE0E8]"
                  >
                    <HelpCircle className="h-4 w-4 shrink-0 text-[#8B94A3]" aria-hidden="true" />
                    <span>{q}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>

          <div className="flex items-center justify-between border-t border-[#28303E] bg-[#13171E] px-4 py-2 font-mono text-[11px] text-[#8B94A3]">
            <span>↑ ↓ to navigate · Enter to open</span>
            <span>Esc to close</span>
          </div>
        </Command>
      </div>
    </div>
  )
}
