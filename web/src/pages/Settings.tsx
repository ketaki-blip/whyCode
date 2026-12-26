import { useState } from 'react'
import { CheckCircle2, KeyRound, LogOut, RotateCcw, User } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { useAuth } from '../context/AuthContext'
import { useWorkspace } from '../context/WorkspaceContext'

export function SettingsPage() {
  const { user, updateProfile, signOut } = useAuth()
  const { settings, updateSettings, quotaUsed, quotaLimit, resetQuota, setRoute } = useWorkspace()

  const [name, setName] = useState(user?.name ?? '')
  const [role, setRole] = useState(user?.role ?? '')
  const [savedNotice, setSavedNotice] = useState(false)

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    updateProfile({ name, role })
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), 2000)
  }

  return (
    <AppShell title="Settings" subtitle="Account · Quota · Display">
      <div className="grid max-w-[920px] grid-cols-1 gap-6">
        {/* Profile */}
        <section className="rounded-[6px] border border-[#28303E] bg-[#171C24] p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <User className="h-4 w-4 text-[#FFB000]" aria-hidden="true" />
            <h2 className="font-display text-[20px] font-medium text-[#F2EBDD]">Profile</h2>
          </div>

          {user ? (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="set-name"
                    className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.06em] text-[#9AA4B5]"
                  >
                    Display name
                  </label>
                  <input
                    id="set-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-10 w-full rounded-[4px] border border-[#323C4D] bg-[#0E1116] px-3 text-[14px] text-[#F2EBDD] focus:border-[#FFB000] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="set-role"
                    className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.06em] text-[#9AA4B5]"
                  >
                    Role
                  </label>
                  <input
                    id="set-role"
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="h-10 w-full rounded-[4px] border border-[#323C4D] bg-[#0E1116] px-3 text-[14px] text-[#F2EBDD] focus:border-[#FFB000] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-[12px] text-[#8B94A3]">
                <span>
                  {user.email} · {user.authProvider} · {user.plan}
                </span>
                <div className="flex items-center gap-3">
                  {savedNotice && (
                    <span className="inline-flex items-center gap-1 text-[#3DBE7A]">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Saved
                    </span>
                  )}
                  <button
                    type="submit"
                    className="rounded-[4px] bg-[#FFB000] px-4 py-1.5 font-sans text-[13px] font-semibold text-[#1A1200] hover:bg-[#FFC133]"
                  >
                    Save profile
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-[14px] text-[#9AA4B5]">
                You are browsing in guest demo mode. Sign in to save profile details and cases.
              </p>
              <button
                type="button"
                onClick={() => setRoute('auth')}
                className="rounded-[4px] bg-[#FFB000] px-4 py-2 text-[14px] font-semibold text-[#1A1200]"
              >
                Sign in
              </button>
            </div>
          )}
        </section>

        {/* Backend & API Keys Status */}
        <section className="rounded-[6px] border border-[#28303E] bg-[#171C24] p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <KeyRound className="h-4 w-4 text-[#FFB000]" aria-hidden="true" />
            <h2 className="font-display text-[20px] font-medium text-[#F2EBDD]">
              AI model setup (for backend)
            </h2>
          </div>

          <div className="space-y-3 text-[13px]">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-[#262E3D] bg-[#0E1116] px-4 py-3">
              <div>
                <p className="font-mono text-[12px] text-[#F2EBDD]">LLM_MODEL</p>
                <p className="text-[12px] text-[#8B94A3]">{settings.llmModel}</p>
              </div>
              <span className="rounded-[2px] border border-[#3DBE7A]/40 bg-[#3DBE7A]/10 px-2 py-0.5 font-mono text-[10px] uppercase text-[#3DBE7A]">
                configured for .env
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-[#262E3D] bg-[#0E1116] px-4 py-3">
              <div>
                <p className="font-mono text-[12px] text-[#F2EBDD]">EMBED_MODEL</p>
                <p className="text-[12px] text-[#8B94A3]">{settings.embedModel}</p>
              </div>
              <span className="rounded-[2px] border border-[#3DBE7A]/40 bg-[#3DBE7A]/10 px-2 py-0.5 font-mono text-[10px] uppercase text-[#3DBE7A]">
                search index ready
              </span>
            </div>

            <p className="pt-1 font-mono text-[11px] text-[#8B94A3]">
              Keep keys in <span className="text-[#F2EBDD]">api/.env</span> only.
            </p>
          </div>
        </section>

        {/* Quota & UI Preferences */}
        <section className="rounded-[6px] border border-[#28303E] bg-[#171C24] p-6">
          <h2 className="mb-4 font-display text-[20px] font-medium text-[#F2EBDD]">
            Display & daily limit
          </h2>

          <div className="space-y-4">
            <label className="flex items-center justify-between gap-4">
              <div>
                <span className="block text-[14px] text-[#F2EBDD]">Card tilt (max ±1°)</span>
                <span className="block text-[12px] text-[#8B94A3]">
                  Slightly rotate pinned paper cards on the evidence board.
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.cardTilt}
                onChange={(e) => updateSettings({ cardTilt: e.target.checked })}
                className="h-4 w-4 accent-[#FFB000]"
              />
            </label>

            <label className="flex items-center justify-between gap-4">
              <div>
                <span className="block text-[14px] text-[#F2EBDD]">Reduced motion</span>
                <span className="block text-[12px] text-[#8B94A3]">
                  Turn off thread drawing, card drop, and stamp animations.
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
                className="h-4 w-4 accent-[#FFB000]"
              />
            </label>

            <label className="flex items-center justify-between gap-4">
              <div>
                <span className="block text-[14px] text-[#F2EBDD]">
                  Show “limit reached” warning
                </span>
                <span className="block text-[12px] text-[#8B94A3]">
                  Turn this on to preview what happens when the free daily limit runs out.
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.simulateRateLimit}
                onChange={(e) => updateSettings({ simulateRateLimit: e.target.checked })}
                className="h-4 w-4 accent-[#FFB000]"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#242C3A] pt-4">
              <div className="font-mono text-[12px] text-[#A2ABB9]">
                Daily demo quota used:{' '}
                <strong className="text-[#F2EBDD]">
                  {quotaUsed}/{quotaLimit}
                </strong>
              </div>
              <button
                type="button"
                onClick={resetQuota}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#323C4D] px-3 py-1.5 font-mono text-[11px] text-[#C8CDD6] hover:text-[#F2EBDD]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Reset quota</span>
              </button>
            </div>
          </div>
        </section>

        {/* Sign Out */}
        {user && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                signOut()
                setRoute('landing')
              }}
              className="inline-flex items-center gap-2 rounded-[4px] border border-[#E5484D]/50 bg-[#E5484D]/10 px-4 py-2 text-[14px] font-medium text-[#F0787C] hover:bg-[#E5484D]/20"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        )}
      </div>
    </AppShell>
  )
}
