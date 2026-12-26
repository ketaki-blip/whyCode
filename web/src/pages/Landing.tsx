import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useWorkspace } from '../context/WorkspaceContext'

const EXAMPLES = [
  { label: 'sleep(2)', file: 'retry.py', line: 42 },
  { label: 'CONNECT_TIMEOUT = 17', file: 'timeouts.py', line: 18 },
  { label: 'ENABLE_FAST_PATH = False', file: 'flags.py', line: 12 },
]

export function LandingPage() {
  const { isAuthenticated } = useAuth()
  const {
    setRoute,
    setAuthMode,
    openCase,
    indexRepoFromUrl,
    setIndexModalOpen,
    pendingRepoUrl,
    setPendingRepoUrl,
  } = useWorkspace()

  const [repoInput, setRepoInput] = useState(pendingRepoUrl)
  const [error, setError] = useState<string | null>(null)

  const handleOpenRepo = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const result = indexRepoFromUrl(repoInput.trim())
    if (!result.ok) {
      setError('Enter a public GitHub URL like https://github.com/owner/repo')
      return
    }
    setPendingRepoUrl('')
    setIndexModalOpen(true)
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0E1116] text-[#EAE6DE]">
      {/* Simple header */}
      <header className="mx-auto flex h-16 w-full max-w-[1040px] items-center justify-between px-6">
        <button
          type="button"
          onClick={() => setRoute('landing')}
          className="flex items-center gap-2.5 text-left"
        >
          <span aria-hidden="true" className="h-4 w-[3px] rounded-full bg-[#FFB000]" />
          <span className="font-display text-[21px] font-semibold tracking-[-0.02em] text-[#F2EBDD]">
            WhyCode
          </span>
        </button>

        <nav className="flex items-center gap-3">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => setRoute('dashboard')}
              className="rounded-[6px] bg-[#FFB000] px-4 py-2 text-[14px] font-medium text-[#1A1200] transition-colors hover:bg-[#FFC133]"
            >
              Open app
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signin')
                  setRoute('auth')
                }}
                className="px-3 py-2 text-[14px] text-[#A6AEBC] transition-colors hover:text-[#F2EBDD]"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup')
                  setRoute('auth')
                }}
                className="rounded-[6px] bg-[#1A202B] px-4 py-2 text-[14px] font-medium text-[#F2EBDD] transition-colors hover:bg-[#242C3B]"
              >
                Sign up
              </button>
            </>
          )}
        </nav>
      </header>

      {/* Spacious, uncluttered hero */}
      <main className="mx-auto flex w-full max-w-[780px] flex-1 flex-col items-center justify-center px-6 pt-12 pb-20 text-center">
        <h1 className="font-display text-[42px] font-medium leading-[1.12] tracking-[-0.03em] text-[#F2EBDD] sm:text-[58px]">
          Every line has a story.
        </h1>

        <p className="mt-4 max-w-[460px] text-[17px] leading-[1.55] text-[#9AA3B2]">
          Paste a GitHub repo and click any line to see why it was written, with links to proof.
        </p>

        {/* Single primary input */}
        <form
          onSubmit={handleOpenRepo}
          className="mt-9 flex w-full max-w-[540px] flex-col gap-2.5 sm:flex-row"
        >
          <input
            type="url"
            value={repoInput}
            onChange={(e) => {
              setRepoInput(e.target.value)
              if (error) setError(null)
            }}
            placeholder="https://github.com/owner/repo"
            aria-label="Public GitHub repository URL"
            className="h-12 flex-1 rounded-[6px] border border-[#2A3240] bg-[#151A22] px-4 font-mono text-[13px] text-[#F2EBDD] placeholder:text-[#6D7686] focus:border-[#FFB000] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-[6px] bg-[#FFB000] px-6 text-[15px] font-semibold text-[#1A1200] transition-colors hover:bg-[#FFC133]"
          >
            <span>Open</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        {error && (
          <p role="alert" className="mt-2.5 text-[13px] text-[#F0787C]">
            {error}
          </p>
        )}

        {/* Quiet inline examples */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-[13px] text-[#7D8798]">
          <span className="mr-1">Try an example:</span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => openCase(ex.file, ex.line, 'acme/payments')}
              className="rounded-full border border-[#262E3C] bg-[#151A22] px-3 py-1 font-mono text-[12px] text-[#D8DDE6] transition-colors hover:border-[#FFB000]/70 hover:text-[#F2EBDD]"
            >
              {ex.label}
            </button>
          ))}
        </div>

        {/* One calm, minimal visual preview */}
        <button
          type="button"
          onClick={() => openCase('retry.py', 42, 'acme/payments')}
          className="group mt-16 w-full max-w-[740px] rounded-[10px] border border-[#232A36] bg-[#141820] p-6 text-left transition-colors hover:border-[#343E50] sm:p-8"
        >
          <div className="flex flex-col items-stretch gap-5 sm:flex-row sm:items-center sm:gap-0">
            {/* Code snippet */}
            <div className="flex-1 rounded-[6px] border border-[#262E3C] bg-[#0E1116] px-4 py-3.5">
              <div className="text-[11px] text-[#7D8798]">retry.py · Line 42</div>
              <div className="mt-1.5 font-mono text-[14px] text-[#FFF3D1]">sleep(2)</div>
            </div>

            {/* Clean amber thread line */}
            <div className="hidden h-[2px] w-12 shrink-0 bg-[#FFB000] sm:block" aria-hidden="true" />

            {/* Clean paper answer */}
            <div className="paper-card flex-[1.35] border border-[#E0D6C3] px-5 py-4">
              <p className="font-display text-[19px] font-medium leading-[1.3] text-[#16181D]">
                Stops customers from being charged twice when a payment retries.
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#5C574D]">
                <span>Commit a1f3 · PR 150 · Issue #142</span>
                <span className="rounded-full bg-[#E5484D]/12 px-2.5 py-0.5 font-medium text-[#C62F35]">
                  High risk
                </span>
              </div>
            </div>
          </div>
        </button>
      </main>

      {/* Quiet minimal footer */}
      <footer className="border-t border-[#1D232E]">
        <div className="mx-auto flex max-w-[1040px] items-center justify-between px-6 py-5 text-[13px] text-[#6F7888]">
          <span>WhyCode</span>
          <span>Public GitHub repositories · Demo works without signing in</span>
        </div>
      </footer>
    </div>
  )
}
