import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { UserProfile } from '../types'

interface StoredAccount {
  profile: UserProfile
  passKey: string
}

interface AuthContextValue {
  user: UserProfile | null
  isAuthenticated: boolean
  signIn: (email: string, password: string) => { ok: boolean; error?: string }
  signUp: (name: string, email: string, password: string, role?: string) => { ok: boolean; error?: string }
  signInWithDemo: () => void
  signInWithGithubDemo: () => void
  updateProfile: (patch: Partial<Pick<UserProfile, 'name' | 'role'>>) => void
  signOut: () => void
}

const USERS_KEY = 'whycode_accounts_v1'
const SESSION_KEY = 'whycode_session_v1'

const DEMO_PROFILE: UserProfile = {
  id: 'usr-demo',
  name: 'Dinesh Sonsale',
  email: 'investigator@whycode.dev',
  role: 'Staff Engineer',
  authProvider: 'demo',
  createdAt: '2026-12-26',
  plan: 'Free tier',
}

function encodeDemoPass(raw: string): string {
  // Lightweight local obfuscation for demo-only browser auth (not real backend crypto).
  return btoa(unescape(encodeURIComponent(`wc:${raw}`)))
}

function loadAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(USERS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveAccounts(accounts: StoredAccount[]) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(accounts))
  } catch {
    // Ignore storage quota issues in private browsing.
  }
}

function loadSession(): UserProfile | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    return JSON.parse(raw) as UserProfile
  } catch {
    return null
  }
}

function saveSession(profile: UserProfile | null) {
  try {
    if (profile) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(profile))
    } else {
      localStorage.removeItem(SESSION_KEY)
    }
  } catch {
    // Ignore storage errors.
  }
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => loadSession())

  useEffect(() => {
    saveSession(user)
  }, [user])

  const signUp = useCallback(
    (name: string, email: string, password: string, role = 'Developer') => {
      const cleanName = name.trim()
      const cleanEmail = email.trim().toLowerCase()
      if (cleanName.length < 2) {
        return { ok: false, error: 'Enter your full name (at least 2 characters).' }
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return { ok: false, error: 'Enter a valid email address.' }
      }
      if (password.length < 6) {
        return { ok: false, error: 'Password must be at least 6 characters.' }
      }

      const accounts = loadAccounts()
      if (accounts.some((a) => a.profile.email === cleanEmail) || cleanEmail === DEMO_PROFILE.email) {
        return { ok: false, error: 'An account with this email already exists. Try signing in.' }
      }

      const profile: UserProfile = {
        id: `usr-${Date.now()}`,
        name: cleanName,
        email: cleanEmail,
        role: role.trim() || 'Developer',
        authProvider: 'email',
        createdAt: new Date().toISOString().slice(0, 10),
        plan: 'Free tier',
      }

      saveAccounts([...accounts, { profile, passKey: encodeDemoPass(password) }])
      setUser(profile)
      return { ok: true }
    },
    [],
  )

  const signIn = useCallback((email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !password) {
      return { ok: false, error: 'Enter both email and password.' }
    }

    if (cleanEmail === DEMO_PROFILE.email && password === 'whycode123') {
      setUser(DEMO_PROFILE)
      return { ok: true }
    }

    const accounts = loadAccounts()
    const match = accounts.find((a) => a.profile.email === cleanEmail)
    if (!match || match.passKey !== encodeDemoPass(password)) {
      return { ok: false, error: 'Incorrect email or password. Try the demo sign-in below.' }
    }

    setUser(match.profile)
    return { ok: true }
  }, [])

  const signInWithDemo = useCallback(() => {
    setUser(DEMO_PROFILE)
  }, [])

  const signInWithGithubDemo = useCallback(() => {
    setUser({
      id: 'usr-github-preview',
      name: 'GitHub Investigator',
      email: 'dev@github-preview.local',
      role: 'Maintainer',
      authProvider: 'github-demo',
      createdAt: new Date().toISOString().slice(0, 10),
      plan: 'Free tier',
    })
  }, [])

  const updateProfile = useCallback(
    (patch: Partial<Pick<UserProfile, 'name' | 'role'>>) => {
      setUser((prev) => {
        if (!prev) return prev
        const next: UserProfile = {
          ...prev,
          name: patch.name?.trim() || prev.name,
          role: patch.role?.trim() || prev.role,
        }
        const accounts = loadAccounts()
        const idx = accounts.findIndex((a) => a.profile.id === next.id)
        if (idx >= 0) {
          accounts[idx] = { ...accounts[idx], profile: next }
          saveAccounts(accounts)
        }
        return next
      })
    },
    [],
  )

  const signOut = useCallback(() => {
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        signIn,
        signUp,
        signInWithDemo,
        signInWithGithubDemo,
        updateProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
