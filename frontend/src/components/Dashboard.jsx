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
          <h1>Overview</h1>
          <p className="dashboard-subtitle">Track your job search progress.</p>
        </div>
        <button className="primary-button" type="button" onClick={onViewApplications}>
          <span aria-hidden="true">+</span>
          Add application
        </button>
      </header>

      {error && <div className="content-error" role="alert">{error}</div>}

      {loading ? (
        <div className="content-loading" role="status">Loading dashboard…</div>
      ) : (
        <>
          <section className="pipeline-panel" aria-labelledby="pipeline-title">
            <div className="pipeline-panel-header">
              <div>
                <p className="page-eyebrow">Application pipeline</p>
                <h2 id="pipeline-title">Where your applications stand</h2>
              </div>
              <div className="pipeline-total">
                <strong>{stats.total}</strong>
                <span>Total applications</span>
              </div>
            </div>

            <div className="pipeline-bar" aria-label="Application status distribution">
              {statuses.map((status) => {
                const width = stats.total > 0 ? (stats[status] / stats.total) * 100 : 0
                return (
                  <span
                    key={status}
                    className={`pipeline-segment pipeline-${status.toLowerCase()}`}
                    style={{ width: `${width}%` }}
                    title={`${status}: ${stats[status]}`}
                  />
                )
              })}
            </div>

            <div className="pipeline-stages">
              {[
                ['Applied', stats.Applied, 'applied'],
                ['Interview', stats.Interview, 'interview'],
                ['Selected', stats.Selected, 'selected'],
                ['Rejected', stats.Rejected, 'rejected'],
              ].map(([label, count, tone]) => (
                <article className="pipeline-stage" key={label}>
                  <div className="pipeline-stage-heading">
                    <span className={`pipeline-dot pipeline-dot-${tone}`} aria-hidden="true" />
                    <p>{label}</p>
                  </div>
                  <strong>{count}</strong>
                </article>
              ))}
            </div>
          </section>

          <section className="dashboard-insights" aria-label="Application insights">
            <article className="insight-card">
              <p>Active applications</p>
              <strong>{stats.Applied + stats.Interview}</strong>
              <span>Applied and Interview</span>
            </article>
            <article className="insight-card">
              <p>In interview</p>
              <strong>{stats.Interview}</strong>
              <span>{stats.total > 0 ? `${Math.round((stats.Interview / stats.total) * 100)}% of applications` : 'No applications yet'}</span>
            </article>
            <article className="insight-card">
              <p>Recent applications</p>
              <strong>{recent.length}</strong>
              <span>Latest records</span>
            </article>
          </section>

          <div className="dashboard-content-grid">
            <section className="recent-card" aria-labelledby="recent-title">
              <div className="section-heading">
                <div>
                  <p className="page-eyebrow">Latest activity</p>
                  <h2 id="recent-title">Recent applications</h2>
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
                      <div className="recent-meta">
                        <span>{application.location || application.jobType || 'Details not set'}</span>
                        <time>{formatDate(application.appliedDate)}</time>
                      </div>
                      <span className={`status-badge status-${application.status?.toLowerCase()}`}>
                        {application.status}
                      </span>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <aside className="status-breakdown" aria-labelledby="status-breakdown-title">
              <div className="section-heading">
                <div>
                  <p className="page-eyebrow">Status</p>
                  <h2 id="status-breakdown-title">Breakdown</h2>
                </div>
              </div>
              <div className="status-breakdown-list">
                {[
                  ['Applied', stats.Applied, 'applied'],
                  ['Interview', stats.Interview, 'interview'],
                  ['Selected', stats.Selected, 'selected'],
                  ['Rejected', stats.Rejected, 'rejected'],
                ].map(([label, count, tone]) => {
                  const share = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0
                  return (
                    <div className="status-breakdown-row" key={label}>
                      <span className={`status-breakdown-dot status-breakdown-dot-${tone}`} aria-hidden="true" />
                      <span>{label}</span>
                      <strong>{count}</strong>
                      <small>{share}%</small>
                    </div>
                  )
                })}
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  )
}

export default Dashboard
