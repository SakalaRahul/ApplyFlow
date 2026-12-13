
import { useContext, useEffect, useRef, useState } from 'react'
import { AuthContext } from '../AuthContext.jsx'
import Dashboard from './Dashboard.jsx'
import ApplicationsPage from './ApplicationsPage.jsx'

const AppShell = () => {
  const { user, logout } = useContext(AuthContext)
  const [activeView, setActiveView] = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const menuButtonRef = useRef(null)
  const sidebarRef = useRef(null)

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

    if (sidebarOpen) {
      requestAnimationFrame(() => menuButtonRef.current?.focus())
    }
  }

  useEffect(() => {
    if (!sidebarOpen) return undefined

    const sidebar = sidebarRef.current
    const focusable = sidebar?.querySelectorAll(
      'button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])',
    )

    focusable?.[0]?.focus()

    const handleDrawerKeydown = (event) => {
      if (event.key === 'Escape') {
        setSidebarOpen(false)
        requestAnimationFrame(() => menuButtonRef.current?.focus())
        return
      }

      if (event.key !== 'Tab' || !focusable?.length) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleDrawerKeydown)

    return () => document.removeEventListener('keydown', handleDrawerKeydown)
  }, [sidebarOpen])

  return (
    <div className="app-shell">
      <aside
        ref={sidebarRef}
        id="app-sidebar"
        className={`app-sidebar ${sidebarOpen ? 'app-sidebar-open' : ''}`}
        aria-label="Workspace sidebar"
        role={sidebarOpen ? 'dialog' : 'complementary'}
        aria-modal={sidebarOpen ? 'true' : undefined}
      >
        <div className="app-brand-row">
          <button
            className="app-brand"
            type="button"
            onClick={() => navigate('overview')}
          >
            <span className="brand-mark" aria-hidden="true">A</span>
            <span className="app-brand-copy">
              <strong>ApplyFlow</strong>
              <small>Job tracker</small>
            </span>
          </button>

          <button
            className="app-sidebar-close"
            type="button"
            aria-label="Close navigation"
            onClick={() => {
              setSidebarOpen(false)
              requestAnimationFrame(() => menuButtonRef.current?.focus())
            }}
          >
            ×
          </button>
        </div>

        <p className="app-nav-heading">Workspace</p>

        <nav className="app-nav" aria-label="Main navigation">
          <button
            type="button"
            className={activeView === 'overview' ? 'app-nav-active' : ''}
            aria-current={activeView === 'overview' ? 'page' : undefined}
            onClick={() => navigate('overview')}
          >
            <span className="app-nav-icon" aria-hidden="true">
              <span className="app-nav-grid-dot" />
              <span className="app-nav-grid-dot" />
              <span className="app-nav-grid-dot" />
              <span className="app-nav-grid-dot" />
            </span>
            <span>Overview</span>
            {activeView === 'overview' && (
              <span className="app-nav-indicator" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className={activeView === 'applications' ? 'app-nav-active' : ''}
            aria-current={activeView === 'applications' ? 'page' : undefined}
            onClick={() => navigate('applications')}
          >
            <span className="app-nav-icon app-nav-briefcase" aria-hidden="true">
              ▤
            </span>
            <span>Applications</span>
            {activeView === 'applications' && (
              <span className="app-nav-indicator" aria-hidden="true" />
            )}
          </button>
        </nav>

        <div className="app-profile">
          <span className="app-profile-avatar" aria-hidden="true">
            {initials}
          </span>

          <span className="app-profile-copy">
            <strong>{displayName}</strong>
            <small>{email}</small>
          </span>

          <button
            className="app-sidebar-logout"
            type="button"
            onClick={logout}
            aria-label={`Log out ${displayName}`}
          >
            <span aria-hidden="true">↗</span>
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          className="app-sidebar-backdrop"
          type="button"
          tabIndex={-1}
          aria-label="Close navigation"
          onClick={() => {
            setSidebarOpen(false)
            requestAnimationFrame(() => menuButtonRef.current?.focus())
          }}
        />
      )}

      <div className="app-workspace">
        <header className="app-topbar">
          <button
            ref={menuButtonRef}
            className="app-menu-button"
            type="button"
            aria-label="Open navigation"
            aria-controls="app-sidebar"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen(true)}
          >
            <span aria-hidden="true">☰</span>
            <span>Menu</span>
          </button>

          <div className="app-breadcrumb" aria-label="Current page">
            <span>Workspace</span>
            <span className="app-breadcrumb-separator" aria-hidden="true">
              /
            </span>
            <strong>
              {activeView === 'overview' ? 'Overview' : 'Applications'}
            </strong>
          </div>

          <div className="app-topbar-actions">
            <span className="app-topbar-status">
              <span aria-hidden="true" />
              Active workspace
            </span>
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
