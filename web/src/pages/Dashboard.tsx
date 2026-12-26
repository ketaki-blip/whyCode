import { ArrowRight, FolderGit2, Plus } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { useAuth } from '../context/AuthContext'
import { useWorkspace } from '../context/WorkspaceContext'

export function DashboardPage() {
  const { user } = useAuth()
  const {
    repos,
    savedCases,
    zombies,
    evalQuestions,
    openCase,
    openTimeline,
    setRoute,
    setIndexModalOpen,
  } = useWorkspace()

  const passedEval = evalQuestions.filter((q) => q.lastResult === 'pass').length
  const accuracy = Math.round((passedEval / evalQuestions.length) * 100)
  const flaggedZombies = zombies.filter((z) => z.status === 'flagged').length

  return (
    <AppShell
      title="Home"
      rightSlot={
        <button
          type="button"
          onClick={() => setIndexModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#FFB000] px-3.5 py-1.5 text-[13px] font-semibold text-[#1A1200] transition-colors hover:bg-[#FFC133]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add repo</span>
        </button>
      }
    >
      <div className="space-y-10">
        {/* Simple greeting */}
        <div>
          <h2 className="font-display text-[30px] font-medium tracking-[-0.02em] text-[#F2EBDD]">
            {user ? `Welcome back, ${user.name.split(' ')[0]}.` : 'Your workspace.'}
          </h2>
          <p className="mt-1 text-[15px] text-[#8B94A3]">
            Pick a project to explain code or check its history.
          </p>
        </div>

        {/* Calm metric row */}
        <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-[8px] border border-[#222936] bg-[#151A22] p-5">
            <p className="text-[13px] text-[#8B94A3]">Projects</p>
            <p className="mt-1.5 font-display text-[30px] font-medium text-[#F2EBDD]">
              {repos.length}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRoute('cases')}
            className="rounded-[8px] border border-[#222936] bg-[#151A22] p-5 text-left transition-colors hover:border-[#343E50]"
          >
            <p className="text-[13px] text-[#8B94A3]">Saved answers</p>
            <p className="mt-1.5 font-display text-[30px] font-medium text-[#F2EBDD]">
              {savedCases.length}
            </p>
          </button>
          <button
            type="button"
            onClick={() => setRoute('zombie')}
            className="rounded-[8px] border border-[#222936] bg-[#151A22] p-5 text-left transition-colors hover:border-[#343E50]"
          >
            <p className="text-[13px] text-[#8B94A3]">Old code flags</p>
            <p className="mt-1.5 font-display text-[30px] font-medium text-[#FFB000]">
              {flaggedZombies}
            </p>
          </button>
          <button
            type="button"
            onClick={() => setRoute('eval')}
            className="rounded-[8px] border border-[#222936] bg-[#151A22] p-5 text-left transition-colors hover:border-[#343E50]"
          >
            <p className="text-[13px] text-[#8B94A3]">Accuracy</p>
            <p className="mt-1.5 font-display text-[30px] font-medium text-[#3DBE7A]">
              {accuracy}%
            </p>
          </button>
        </section>

        {/* Clean project list */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-[#F2EBDD]">Projects</h3>
            <button
              type="button"
              onClick={() => setIndexModalOpen(true)}
              className="text-[13px] font-medium text-[#FFB000] hover:underline"
            >
              Add project
            </button>
          </div>

          <div className="divide-y divide-[#1F2530] overflow-hidden rounded-[8px] border border-[#222936] bg-[#151A22]">
            {repos.map((repo) => (
              <div
                key={repo.id}
                className="flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <FolderGit2 className="h-4 w-4 shrink-0 text-[#FFB000]" aria-hidden="true" />
                    <span className="truncate font-mono text-[14px] font-medium text-[#F2EBDD]">
                      {repo.slug}
                    </span>
                  </div>
                  <p className="mt-1 text-[13px] text-[#8B94A3]">
                    {repo.commits} changes · {repo.prs} reviews · {repo.issues} issues
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openTimeline(repo.defaultFile, repo.defaultLine, repo.slug)}
                    className="rounded-[6px] border border-[#2A3240] px-3.5 py-1.5 text-[13px] text-[#C8CDD6] transition-colors hover:border-[#3D4759] hover:text-[#F2EBDD]"
                  >
                    History
                  </button>
                  <button
                    type="button"
                    onClick={() => openCase(repo.defaultFile, repo.defaultLine, repo.slug)}
                    className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#1E2531] px-3.5 py-1.5 text-[13px] font-medium text-[#F2EBDD] transition-colors hover:bg-[#FFB000] hover:text-[#1A1200]"
                  >
                    <span>Explain</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Recent answers */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-[#F2EBDD]">Recent answers</h3>
            <button
              type="button"
              onClick={() => setRoute('cases')}
              className="text-[13px] text-[#8B94A3] hover:text-[#F2EBDD]"
            >
              View all
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {savedCases.slice(0, 3).map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => openCase(entry.file, entry.line, entry.repo)}
                className="paper-card border border-[#DDD3BE] p-5 text-left transition-transform hover:-translate-y-0.5"
              >
                <div className="mb-2 flex items-center justify-between text-[12px] text-[#666156]">
                  <span className="font-mono">
                    {entry.file}:{entry.line}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      entry.status === 'unsolved'
                        ? 'bg-[#E3DED3] text-[#565248]'
                        : entry.riskLevel === 'high'
                          ? 'bg-[#E5484D]/12 text-[#B82D33]'
                          : entry.riskLevel === 'medium'
                            ? 'bg-[#FFB000]/18 text-[#8A5400]'
                            : 'bg-[#3DBE7A]/15 text-[#1D7445]'
                    }`}
                  >
                    {entry.status === 'unsolved' ? 'No answer' : `${entry.riskLevel} risk`}
                  </span>
                </div>
                <p className="text-[14px] font-medium leading-[1.45] text-[#16181D]">
                  {entry.verdictPreview}
                </p>
              </button>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  )
}
