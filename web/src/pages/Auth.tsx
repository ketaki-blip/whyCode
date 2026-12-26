import { useState } from 'react'
import { ArrowLeft, GitBranch } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useWorkspace } from '../context/WorkspaceContext'

export function AuthPage() {
  const { signIn, signUp, signInWithDemo, signInWithGithubDemo } = useAuth()
  const { authMode, setAuthMode, setRoute } = useWorkspace()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (authMode === 'signin') {
      const res = signIn(email, password)
      if (!res.ok) {
        setError(res.error ?? 'Could not sign in.')
        return
      }
    } else {
      const res = signUp(name, email, password)
      if (!res.ok) {
        setError(res.error ?? 'Could not create account.')
        return
      }
    }
    setRoute('dashboard')
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0E1116] text-[#EAE6DE]">
      <header className="mx-auto flex h-16 w-full max-w-[1040px] items-center justify-between px-6">
        <button
          type="button"
          onClick={() => setRoute('landing')}
          className="inline-flex items-center gap-2 text-[14px] text-[#8B94A3] transition-colors hover:text-[#F2EBDD]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={() => setRoute('landing')}
          className="flex items-center gap-2"
        >
          <span aria-hidden="true" className="h-4 w-[3px] rounded-full bg-[#FFB000]" />
          <span className="font-display text-[20px] font-semibold text-[#F2EBDD]">WhyCode</span>
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center px-6 pb-16">
        <div className="rounded-[10px] border border-[#232A36] bg-[#151A22] p-7">
          <h1 className="font-display text-[28px] font-medium tracking-[-0.02em] text-[#F2EBDD]">
            {authMode === 'signin' ? 'Sign in' : 'Create account'}
          </h1>
          <p className="mt-1.5 text-[14px] text-[#8B94A3]">
            {authMode === 'signin'
              ? 'Save your projects and past answers.'
              : 'Start saving answers in seconds.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {authMode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="mb-1.5 block text-[13px] text-[#B5BCC9]">
                  Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="h-11 w-full rounded-[6px] border border-[#2B3342] bg-[#0E1116] px-3.5 text-[14px] text-[#F2EBDD] placeholder:text-[#667082] focus:border-[#FFB000] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-[13px] text-[#B5BCC9]">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 w-full rounded-[6px] border border-[#2B3342] bg-[#0E1116] px-3.5 text-[14px] text-[#F2EBDD] placeholder:text-[#667082] focus:border-[#FFB000] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-[13px] text-[#B5BCC9]">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 w-full rounded-[6px] border border-[#2B3342] bg-[#0E1116] px-3.5 text-[14px] text-[#F2EBDD] placeholder:text-[#667082] focus:border-[#FFB000] focus:outline-none"
              />
            </div>

            {error && (
              <p role="alert" className="text-[13px] text-[#F0787C]">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="h-11 w-full rounded-[6px] bg-[#FFB000] text-[15px] font-semibold text-[#1A1200] transition-colors hover:bg-[#FFC133]"
            >
              {authMode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-[12px] text-[#6D7686]">
            <span className="h-px flex-1 bg-[#252C38]" />
            <span>or</span>
            <span className="h-px flex-1 bg-[#252C38]" />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                signInWithDemo()
                setRoute('dashboard')
              }}
              className="h-10 rounded-[6px] border border-[#2E3747] bg-[#0E1116] text-[13px] font-medium text-[#E5E9F0] transition-colors hover:border-[#FFB000]/70"
            >
              Demo account
            </button>
            <button
              type="button"
              onClick={() => {
                signInWithGithubDemo()
                setRoute('dashboard')
              }}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[6px] border border-[#2E3747] bg-[#0E1116] text-[13px] font-medium text-[#E5E9F0] transition-colors hover:border-[#FFB000]/70"
            >
              <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
              <span>GitHub</span>
            </button>
          </div>

          <p className="mt-6 text-center text-[13px] text-[#8B94A3]">
            {authMode === 'signin' ? 'New here? ' : 'Already have an account? '}
            <button
              type="button"
              onClick={() => {
                setAuthMode(authMode === 'signin' ? 'signup' : 'signin')
                setError(null)
              }}
              className="font-medium text-[#FFB000] hover:underline"
            >
              {authMode === 'signin' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        </div>

        <p className="mt-4 text-center text-[12px] text-[#6D7686]">
          Demo login: investigator@whycode.dev / whycode123
        </p>
      </main>
    </div>
  )
}
