import { useContext, useState } from 'react'
import { AuthContext } from '../AuthContext.jsx'
import Dashboard from './Dashboard.jsx'
import ApplicationsPage from './ApplicationsPage.jsx'

const AppShell = () => {
  const { user, logout } = useContext(AuthContext)
  const [activeView, setActiveView] = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const fullName = typeof user.fullName === 'string' ? user.fullName.trim() : ''
  const email = typeof user.email === 'string' ? user.email.trim() : ''
  const displayName = fullName || email || 'ApplyFlow user'
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')

  const navigate = (view) => {
    setActiveView(view)
    setSidebarOpen(false)
  }

  return (
    <div className="app-shell">
      <aside className={`app-sidebar ${sidebarOpen ? 'app-sidebar-open' : ''}`}>
        <button className="app-brand" type="button" onClick={() => navigate('overview')}>
          <span className="brand-mark" aria-hidden="true">A</span>
          <span>ApplyFlow</span>
        </button>

        <nav className="app-nav" aria-label="Main navigation">
          <button
            type="button"
            className={activeView === 'overview' ? 'app-nav-active' : ''}
            onClick={() => navigate('overview')}
          >
            Overview
          </button>
          <button
            type="button"
            className={activeView === 'applications' ? 'app-nav-active' : ''}
            onClick={() => navigate('applications')}
          >
            Applications
          </button>
        </nav>

        <button className="app-sidebar-logout" type="button" onClick={logout}>
          Log out
        </button>
      </aside>

      {sidebarOpen && (
        <button
          className="app-sidebar-backdrop"
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="app-workspace">
        <header className="app-topbar">
          <button
            className="app-menu-button"
            type="button"
            aria-label="Open navigation"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen(true)}
          >
            Menu
          </button>
          <div className="app-topbar-actions">
            <div className="app-user">
              <span className="app-user-avatar" aria-hidden="true">{initials}</span>
              <span className="app-user-copy">
                <strong>{displayName}</strong>
                <small>{user.email}</small>
              </span>
            </div>
            <button className="app-topbar-logout" type="button" onClick={logout}>
              Logout
            </button>
          </div>
        </header>

        <main className="app-main">
          {activeView === 'overview'
            ? <Dashboard onViewApplications={() => navigate('applications')} />
            : <ApplicationsPage />}
        </main>
      </div>
    </div>
  )
}

export default AppShell
