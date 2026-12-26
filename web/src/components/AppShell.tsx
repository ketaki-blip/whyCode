import { useState, type ReactNode } from 'react'
import {
  Archive,
  FileSearch,
  FlaskConical,
  GitCommitHorizontal,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Skull,
  X,
  FolderGit2,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useWorkspace } from '../context/WorkspaceContext'
import type { AppRoute } from '../types'

interface NavItem {
  id: AppRoute
  label: string
  Icon: typeof LayoutDashboard
}

interface AppShellProps {
  children: ReactNode
  title?: string
  subtitle?: string
  rightSlot?: ReactNode
  fullBleed?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Home', Icon: LayoutDashboard },
  { id: 'case', label: 'Explain code', Icon: FileSearch },
  { id: 'cases', label: 'Saved answers', Icon: Archive },
  { id: 'timeline', label: 'Line history', Icon: GitCommitHorizontal },
  { id: 'zombie', label: 'Old code check', Icon: Skull },
  { id: 'ask', label: 'Search history', Icon: Search },
  { id: 'eval', label: 'Accuracy tests', Icon: FlaskConical },
]

export function AppShell({
  children,
  title,
  subtitle,
  rightSlot,
  fullBleed = false,
}: AppShellProps) {
  const { user, signOut } = useAuth()
  const {
    route,
    setRoute,
    repos,
    activeRepoSlug,
    setActiveRepoSlug,
    setCommandOpen,
    setIndexModalOpen,
  } = useWorkspace()

  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const initials = user
    ? user.name
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'GU'

  const navigate = (next: AppRoute) => {
    setRoute(next)
    setMobileNavOpen(false)
  }

  const renderSidebarBody = () => (
    <div className="flex h-full flex-col bg-[#11151C] text-[#EAE6DE]">
      {/* Brand */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#1F2530] px-4">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="flex items-center gap-2.5 text-left"
        >
          <span aria-hidden="true" className="h-4 w-[3px] rounded-full bg-[#FFB000]" />
          <span className="font-display text-[20px] font-semibold leading-none tracking-[-0.02em] text-[#F2EBDD]">
            WhyCode
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation"
          className="rounded-[6px] p-1 text-[#8B94A3] hover:text-[#F2EBDD] lg:hidden"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Project selector */}
      <div className="p-3">
        <div className="mb-1.5 flex items-center justify-between px-1">
          <span className="text-[11px] font-medium text-[#7D8798]">Project</span>
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false)
              setIndexModalOpen(true)
            }}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#FFB000] hover:text-[#FFC94D]"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>
        <div className="relative">
          <FolderGit2
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8B94A3]"
            aria-hidden="true"
          />
          <select
            aria-label="Select active project"
            value={activeRepoSlug}
            onChange={(e) => setActiveRepoSlug(e.target.value)}
            className="h-9 w-full appearance-none rounded-[6px] border border-[#262E3C] bg-[#151A22] pl-8 pr-3 font-mono text-[12px] text-[#F2EBDD] focus:border-[#FFB000] focus:outline-none"
          >
            {repos.map((r) => (
              <option key={r.id} value={r.slug}>
                {r.slug}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Navigation */}
      <nav aria-label="Workspace pages" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-1">
        {NAV_ITEMS.map((item) => {
          const active = route === item.id
          const Icon = item.Icon
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[14px] transition-colors ${
                active
                  ? 'bg-[#FFB000]/12 font-medium text-[#F2EBDD]'
                  : 'text-[#9AA3B2] hover:bg-[#181E28] hover:text-[#F2EBDD]'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${active ? 'text-[#FFB000]' : 'text-[#747E8F]'}`}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </button>
          )
        })}

        <div className="pt-3">
          <button
            type="button"
            onClick={() => navigate('settings')}
            aria-current={route === 'settings' ? 'page' : undefined}
            className={`flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[14px] transition-colors ${
              route === 'settings'
                ? 'bg-[#FFB000]/12 font-medium text-[#F2EBDD]'
                : 'text-[#9AA3B2] hover:bg-[#181E28] hover:text-[#F2EBDD]'
            }`}
          >
            <Settings
              className={`h-4 w-4 shrink-0 ${route === 'settings' ? 'text-[#FFB000]' : 'text-[#747E8F]'}`}
              aria-hidden="true"
            />
            <span>Settings</span>
          </button>
        </div>
      </nav>

      {/* Account footer */}
      <div className="shrink-0 border-t border-[#1F2530] p-3">
        {user ? (
          <div className="flex items-center justify-between gap-2 rounded-[6px] px-2 py-1.5">
            <button
              type="button"
              onClick={() => navigate('settings')}
              className="flex min-w-0 items-center gap-2.5 text-left"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFB000]/15 text-[11px] font-semibold text-[#FFB000]">
                {initials}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium text-[#F2EBDD]">
                  {user.name}
                </span>
                <span className="block truncate text-[11px] text-[#7D8798]">{user.email}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                signOut()
                setRoute('landing')
              }}
              aria-label="Sign out"
              title="Sign out"
              className="shrink-0 rounded-[6px] p-1.5 text-[#7D8798] transition-colors hover:bg-[#1A202B] hover:text-[#F2EBDD]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => navigate('auth')}
            className="w-full rounded-[6px] bg-[#FFB000] px-3 py-2 text-[13px] font-semibold text-[#1A1200] transition-colors hover:bg-[#FFC133]"
          >
            Sign in
          </button>
        )}
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-[#0E1116] text-[#EAE6DE]">
      <aside className="sticky top-0 hidden h-screen w-[228px] shrink-0 border-r border-[#1F2530] lg:block">
        {renderSidebarBody()}
      </aside>

      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileNavOpen(false)
          }}
        >
          <div className="fixed inset-0 bg-[#080A0E]/75" aria-hidden="true" />
          <aside className="relative z-10 h-full w-[252px] border-r border-[#262E3C]">
            {renderSidebarBody()}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[#1F2530] bg-[#0E1116] px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
              className="rounded-[6px] p-1.5 text-[#A6AEBC] hover:bg-[#171C24] hover:text-[#F2EBDD] lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex min-w-0 items-baseline gap-2.5">
              {title && (
                <h1 className="truncate font-display text-[20px] font-medium leading-none text-[#F2EBDD]">
                  {title}
                </h1>
              )}
              {subtitle && (
                <span className="hidden truncate text-[13px] text-[#7D8798] sm:inline">
                  {subtitle}
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {rightSlot}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Search or jump (Ctrl + K)"
              className="inline-flex items-center gap-2 rounded-[6px] border border-[#252C38] bg-[#151A22] px-2.5 py-1.5 text-[12px] text-[#8B94A3] transition-colors hover:border-[#3A4354] hover:text-[#F2EBDD]"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Jump</span>
              <span className="hidden font-mono text-[10px] text-[#6D7686] sm:inline">⌘K</span>
            </button>
          </div>
        </header>

        <main
          className={
            fullBleed
              ? 'flex flex-1 flex-col'
              : 'mx-auto w-full max-w-[1120px] flex-1 p-5 sm:p-8'
          }
        >
          {children}
        </main>
      </div>
    </div>
  )
}
