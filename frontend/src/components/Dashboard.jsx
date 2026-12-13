import { useContext, useEffect, useState } from 'react'
import { AuthContext } from '../AuthContext.jsx'
import { getApplications } from '../api.js'

const statuses = ['Applied', 'Interview', 'Selected', 'Rejected']

const formatDate = (value) => {
  if (!value) return 'Not set'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Not set'
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

const Dashboard = ({ onViewApplications }) => {
  const { token, logout } = useContext(AuthContext)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [stats, setStats] = useState({ total: 0, Applied: 0, Interview: 0, Selected: 0, Rejected: 0 })
  const [recent, setRecent] = useState([])

  useEffect(() => {
    let active = true

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const [totalResponse, ...statusResponses] = await Promise.all([
          getApplications(token, { page: 1, limit: 1, sort: 'desc' }),
          ...statuses.map((status) => getApplications(token, { page: 1, limit: 1, status, sort: 'desc' })),
        ])
        const recentResponse = await getApplications(token, { page: 1, limit: 5, sort: 'desc' })
        if (!active) return

        setStats({
          total: totalResponse.pagination?.total || 0,
          ...Object.fromEntries(statuses.map((status, index) => [
            status,
            statusResponses[index].pagination?.total || 0,
          ])),
        })
        setRecent(recentResponse.applications || [])
      } catch (requestError) {
        if (!active) return
        if (requestError.status === 401) {
          logout()
          return
        }
        setError(requestError.message || 'Could not load dashboard data.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [token, logout])

  return (
    <div className="dashboard-page">
      <header className="page-heading">
        <div>
          <p className="page-eyebrow">Overview</p>
          <h1>Application dashboard</h1>
        </div>
        <button className="primary-button" type="button" onClick={onViewApplications}>
          Manage applications
        </button>
      </header>

      {error && <div className="content-error" role="alert">{error}</div>}

      {loading ? (
        <div className="content-loading" role="status">Loading dashboard…</div>
      ) : (
        <>
          <section className="stat-grid" aria-label="Application statistics">
            {[
              ['Total', stats.total, 'all'],
              ['Applied', stats.Applied, 'applied'],
              ['Interview', stats.Interview, 'interview'],
              ['Selected', stats.Selected, 'selected'],
              ['Rejected', stats.Rejected, 'rejected'],
            ].map(([label, count, tone]) => (
              <article className="stat-card" key={label}>
                <span className={`stat-dot stat-dot-${tone}`} aria-hidden="true" />
                <p>{label}</p>
                <strong>{count}</strong>
              </article>
            ))}
          </section>

          <section className="recent-card">
            <div className="section-heading">
              <div>
                <p className="page-eyebrow">Latest activity</p>
                <h2>Recent applications</h2>
              </div>
              {recent.length > 0 && (
                <button className="text-button" type="button" onClick={onViewApplications}>
                  View all
                </button>
              )}
            </div>

            {recent.length === 0 ? (
              <div className="empty-state">
                <h3>No applications yet</h3>
                <p>Add your first opportunity to start tracking your job search.</p>
                <button className="primary-button" type="button" onClick={onViewApplications}>
                  Open applications
                </button>
              </div>
            ) : (
              <div className="recent-list">
                {recent.map((application) => (
                  <article className="recent-row" key={application.id}>
                    <div className="company-avatar" aria-hidden="true">
                      {application.company?.[0]?.toUpperCase()}
                    </div>
                    <div className="recent-copy">
                      <strong>{application.company}</strong>
                      <span>{application.position}</span>
                    </div>
                    <span className={`status-badge status-${application.status?.toLowerCase()}`}>
                      {application.status}
                    </span>
                    <time>{formatDate(application.appliedDate)}</time>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}

export default Dashboard
