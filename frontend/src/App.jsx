import { useContext } from 'react'
import AuthForm from './components/AuthForm.jsx'
import AppShell from './components/AppShell.jsx'
import { AuthContext, AuthProvider } from './AuthContext.jsx'
import './App.css'

const AppContent = () => {
  const { status, message, retryVerification, logout } = useContext(AuthContext)

  if (status === 'checking') {
    return (
      <main className="auth-state-page" role="status" aria-busy="true">
        <div className="auth-loading">
          <span className="auth-submit-spinner" aria-hidden="true" />
          <span>Checking your session…</span>
        </div>
      </main>
    )
  }

  if (status === 'unavailable') {
    return (
      <main className="auth-state-page">
        <section className="auth-state-card">
          <h1>Can’t verify your session</h1>
          <p className="auth-error" role="alert">{message}</p>
          <div className="auth-state-actions">
            <button className="auth-secondary-button" type="button" onClick={retryVerification}>
              Try again
            </button>
            <button className="auth-secondary-button" type="button" onClick={logout}>
              Sign in with another account
            </button>
          </div>
        </section>
      </main>
    )
  }

  if (status === 'authenticated') return <AppShell />
  return <AuthForm notice={message} />
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App
