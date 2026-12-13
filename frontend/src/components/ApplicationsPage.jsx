import { useContext, useEffect, useState } from 'react'
import { AuthContext } from '../AuthContext.jsx'
import { deleteApplication, getApplications } from '../api.js'
import ApplicationForm from './ApplicationForm.jsx'

const formatDate = (value) => {
  if (!value) return 'Not set'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Not set'
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

const ApplicationsPage = () => {
  const { token, logout } = useContext(AuthContext)
  const [applications, setApplications] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 })
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState('desc')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [formApplication, setFormApplication] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [refreshVersion, setRefreshVersion] = useState(0)

  useEffect(() => {
    let active = true

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const response = await getApplications(token, {
          search,
          status,
          sort,
          page,
          limit: 10,
        })
        if (!active) return
        setApplications(response.applications || [])
        const nextPagination = response.pagination || { page: 1, limit: 10, total: 0, pages: 0 }
        setPagination(nextPagination)
        if (nextPagination.pages === 0 && page !== 1) {
          setPage(1)
        } else if (page > nextPagination.pages) {
          setPage(nextPagination.pages)
        }
      } catch (requestError) {
        if (!active) return
        if (requestError.status === 401) {
          logout()
          return
        }
        setError(requestError.message || 'Could not load applications.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [token, logout, search, status, sort, page, refreshVersion])

  const resetPage = () => setPage(1)

  const handleDelete = async (application) => {
    if (!window.confirm(`Delete ${application.company} — ${application.position}?`)) return
    setError('')
    setNotice('')
    try {
      await deleteApplication(token, application.id)
      setNotice('Application deleted.')
      setRefreshVersion((current) => current + 1)
    } catch (requestError) {
      if (requestError.status === 401) {
        logout()
        return
      }
      setError(requestError.message || 'Could not delete the application.')
    }
  }

  const openCreate = () => {
    setFormApplication(null)
    setFormOpen(true)
  }

  const openEdit = (application) => {
    setFormApplication(application)
    setFormOpen(true)
  }

  const handleSaved = (message) => {
    setFormOpen(false)
    setFormApplication(null)
    setNotice(message)
    setPage(1)
    setRefreshVersion((current) => current + 1)
  }

  return (
    <div className="applications-page">
      <header className="page-heading">
        <div>
          <p className="page-eyebrow">Job tracker</p>
          <h1>Applications</h1>
        </div>
        <button className="primary-button" type="button" onClick={openCreate}>Add application</button>
      </header>

      {notice && <div className="content-success" role="status">{notice}</div>}
      {error && <div className="content-error" role="alert">{error}</div>}

      <section className="application-toolbar" aria-label="Application filters">
        <div className="search-field">
          <label htmlFor="application-search">Search</label>
          <input
            id="application-search"
            type="search"
            placeholder="Company or position"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              resetPage()
            }}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="status-filter">Status</label>
          <select
            id="status-filter"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              resetPage()
            }}
          >
            <option value="">All statuses</option>
            <option>Applied</option>
            <option>Interview</option>
            <option>Selected</option>
            <option>Rejected</option>
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="sort-filter">Applied date</label>
          <select
            id="sort-filter"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value)
              resetPage()
            }}
          >
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </div>
      </section>

      {loading ? (
        <div className="content-loading" role="status">Loading applications…</div>
      ) : applications.length === 0 ? (
        <div className="empty-state">
          <h2>No applications found</h2>
          <p>{search || status ? 'Try changing your search or filters.' : 'Add your first application to get started.'}</p>
          {!search && !status && (
            <button className="primary-button" type="button" onClick={openCreate}>Add application</button>
          )}
        </div>
      ) : (
        <>
          <div className="application-table-wrap">
            <table className="application-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Position</th>
                  <th>Status</th>
                  <th>Location</th>
                  <th>Job type</th>
                  <th>Applied</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {applications.map((application) => (
                  <tr key={application.id}>
                    <td><strong>{application.company}</strong></td>
                    <td>{application.position}</td>
                    <td>
                      <span className={`status-badge status-${application.status?.toLowerCase()}`}>
                        {application.status}
                      </span>
                    </td>
                    <td>{application.location || '—'}</td>
                    <td>{application.jobType || '—'}</td>
                    <td>{formatDate(application.appliedDate)}</td>
                    <td>
                      <div className="table-actions">
                        <button type="button" onClick={() => openEdit(application)}>Edit</button>
                        <button className="delete-action" type="button" onClick={() => handleDelete(application)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="application-cards">
            {applications.map((application) => (
              <article className="application-card" key={application.id}>
                <div className="application-card-heading">
                  <div className="company-avatar" aria-hidden="true">{application.company?.[0]?.toUpperCase()}</div>
                  <div>
                    <h2>{application.company}</h2>
                    <p>{application.position}</p>
                  </div>
                  <span className={`status-badge status-${application.status?.toLowerCase()}`}>
                    {application.status}
                  </span>
                </div>
                <dl>
                  <div><dt>Location</dt><dd>{application.location || '—'}</dd></div>
                  <div><dt>Job type</dt><dd>{application.jobType || '—'}</dd></div>
                  <div><dt>Applied</dt><dd>{formatDate(application.appliedDate)}</dd></div>
                </dl>
                <div className="card-actions">
                  <button type="button" onClick={() => openEdit(application)}>Edit</button>
                  <button className="delete-action" type="button" onClick={() => handleDelete(application)}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {pagination.pages > 1 && (
        <nav className="pagination" aria-label="Application pages">
          <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
            Previous
          </button>
          <span>Page {pagination.page} of {pagination.pages}</span>
          <button type="button" disabled={page >= pagination.pages} onClick={() => setPage((current) => current + 1)}>
            Next
          </button>
        </nav>
      )}

      {formOpen && (
        <ApplicationForm
          application={formApplication}
          onClose={() => setFormOpen(false)}
          onSaved={handleSaved}
        />
      )}
    </div>
  )
}

export default ApplicationsPage
