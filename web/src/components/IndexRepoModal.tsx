import { useState } from 'react'
import { ArrowRight, CheckCircle2, Loader2, X } from 'lucide-react'
import { useWorkspace } from '../context/WorkspaceContext'

export function IndexRepoModal() {
  const {
    indexModalOpen,
    setIndexModalOpen,
    indexing,
    indexRepoFromUrl,
    clearIndexing,
    openCase,
  } = useWorkspace()

  const [url, setUrl] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (!indexModalOpen) return null

  const handleClose = () => {
    setIndexModalOpen(false)
    setError(null)
    if (indexing?.stage === 'done') {
      clearIndexing()
      setUrl('')
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const res = indexRepoFromUrl(url)
    if (!res.ok) {
      setError(res.error ?? 'Could not index repository.')
    }
  }

  const stageLabel =
    indexing?.stage === 'cloning'
      ? 'Downloading project history...'
      : indexing?.stage === 'commits'
        ? 'Reading past changes...'
        : indexing?.stage === 'prs'
          ? 'Checking pull requests & reviews...'
          : indexing?.stage === 'issues'
            ? 'Linking bug reports & issues...'
            : indexing?.stage === 'embeddings'
              ? 'Preparing search index...'
              : 'Ready! You can start exploring.'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080A0E]/82 px-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Index GitHub repository"
        className="w-full max-w-[520px] rounded-[6px] border border-[#323B4B] bg-[#171C24] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-[22px] font-medium text-[#F2EBDD]">
              Add a GitHub project
            </h2>
            <p className="mt-1 text-[13px] text-[#9AA4B5]">
              Paste a public link like <span className="font-mono text-[#F2EBDD]">github.com/owner/repo</span>{' '}
              (works best under 2,000 changes).
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="rounded-[4px] p-1.5 text-[#8B94A3] hover:bg-[#222936] hover:text-[#F2EBDD]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {!indexing ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="index-repo-url"
                className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.06em] text-[#9AA4B5]"
              >
                Repository URL
              </label>
              <input
                id="index-repo-url"
                type="url"
                autoFocus
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value)
                  if (error) setError(null)
                }}
                placeholder="https://github.com/owner/repo"
                className="h-11 w-full rounded-[4px] border border-[#323C4D] bg-[#0E1116] px-3.5 font-mono text-[13px] text-[#F2EBDD] placeholder:text-[#667082] focus:border-[#FFB000] focus:outline-none"
              />
            </div>

            {error && (
              <p role="alert" className="font-mono text-[12px] text-[#F0787C]">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-[4px] border border-[#323C4D] px-4 py-2 text-[14px] text-[#C8CDD6] hover:text-[#F2EBDD]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-[4px] bg-[#FFB000] px-4 py-2 text-[14px] font-semibold text-[#1A1200] hover:bg-[#FFC133]"
              >
                <span>Add project</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="rounded-[4px] border border-[#2B3444] bg-[#0E1116] p-4">
              <div className="flex items-center gap-2.5">
                {indexing.stage === 'done' ? (
                  <CheckCircle2 className="h-5 w-5 text-[#3DBE7A]" aria-hidden="true" />
                ) : (
                  <Loader2 className="h-5 w-5 animate-spin text-[#FFB000]" aria-hidden="true" />
                )}
                <div>
                  <p className="font-mono text-[13px] font-medium text-[#F2EBDD]">
                    {indexing.repoSlug}
                  </p>
                  <p className="text-[12px] text-[#9AA4B5]">{stageLabel}</p>
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-3 gap-2 font-mono text-[12px]">
                <div className="rounded-[2px] bg-[#171C24] p-2.5">
                  <dt className="text-[10px] uppercase tracking-[0.06em] text-[#8B94A3]">Commits</dt>
                  <dd className="mt-1 tabular-nums text-[#F2EBDD]">
                    {indexing.commits}/{indexing.targetCommits}
                  </dd>
                </div>
                <div className="rounded-[2px] bg-[#171C24] p-2.5">
                  <dt className="text-[10px] uppercase tracking-[0.06em] text-[#8B94A3]">PRs</dt>
                  <dd className="mt-1 tabular-nums text-[#F2EBDD]">
                    {indexing.prs}/{indexing.targetPrs}
                  </dd>
                </div>
                <div className="rounded-[2px] bg-[#171C24] p-2.5">
                  <dt className="text-[10px] uppercase tracking-[0.06em] text-[#8B94A3]">Issues</dt>
                  <dd className="mt-1 tabular-nums text-[#F2EBDD]">
                    {indexing.issues}/{indexing.targetIssues}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex justify-end gap-2">
              {indexing.stage === 'done' ? (
                <button
                  type="button"
                  onClick={() => {
                    const slug = indexing.repoSlug
                    clearIndexing()
                    setIndexModalOpen(false)
                    setUrl('')
                    openCase('retry.py', 42, slug)
                  }}
                  className="inline-flex items-center gap-2 rounded-[4px] bg-[#FFB000] px-4 py-2 text-[14px] font-semibold text-[#1A1200] hover:bg-[#FFC133]"
                >
                  <span>Explain code</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <span className="font-mono text-[11px] text-[#8B94A3]">
                  Connecting changes, reviews, and issues...
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
