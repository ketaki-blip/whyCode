import { MotionConfig } from 'motion/react'
import { CommandBar } from './components/CommandBar'
import { IndexRepoModal } from './components/IndexRepoModal'
import { AuthProvider } from './context/AuthContext'
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext'
import { AskSearchPage } from './pages/AskSearch'
import { AuthPage } from './pages/Auth'
import { CasePage } from './pages/Case'
import { CasesLogPage } from './pages/CasesLog'
import { DashboardPage } from './pages/Dashboard'
import { EvalSuitePage } from './pages/EvalSuite'
import { LandingPage } from './pages/Landing'
import { SettingsPage } from './pages/Settings'
import { TimelinePage } from './pages/Timeline'
import { ZombieCodePage } from './pages/ZombieCode'

function AppRouter() {
  const { route, settings } = useWorkspace()

  const renderPage = () => {
    switch (route) {
      case 'landing':
        return <LandingPage />
      case 'auth':
        return <AuthPage />
      case 'dashboard':
        return <DashboardPage />
      case 'case':
        return <CasePage />
      case 'cases':
        return <CasesLogPage />
      case 'timeline':
        return <TimelinePage />
      case 'zombie':
        return <ZombieCodePage />
      case 'ask':
        return <AskSearchPage />
      case 'eval':
        return <EvalSuitePage />
      case 'settings':
        return <SettingsPage />
      default:
        return <LandingPage />
    }
  }

  return (
    <MotionConfig reducedMotion={settings.reducedMotion ? 'always' : 'user'}>
      {renderPage()}
      {route !== 'case' && <CommandBar />}
      <IndexRepoModal />
    </MotionConfig>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <WorkspaceProvider>
        <AppRouter />
      </WorkspaceProvider>
    </AuthProvider>
  )
}
