
import { useContext, useEffect, useState } from 'react'
import { AuthContext } from '../AuthContext.jsx'
import { deleteApplication, getApplications } from '../api.js'
import ApplicationForm from './ApplicationForm.jsx'

const formatDate = (value) => {
  if (!value) return 'Not set'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Not set'
    : date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
}

const getCompanyInitial = (company) =>
  company?.trim()?.[0]?.toUpperCase() || '?'

const getStatusClass = (status) =>
  `status-badge status-${status?.toLowerCase() || 'applied'}`

const ApplicationsPage = () => {
  const { token, logout } = useContext(AuthContext)
  const [applications, setApplications] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  })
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

  const hasActiveFilters = Boolean(
    search.trim() || status || sort !== 'desc',
  )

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

        const nextPagination = response.pagination || {
          page: 1,
          limit: 10,
          total: 0,
          pages: 0,
        }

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

  const clearFilters = () => {
    setSearch('')
    setStatus('')
    setSort('desc')
    setPage(1)
  }

  const handleDelete = async (application) => {
    if (!window.confirm(`Delete ${application.company} — ${application.position}?`)) {
      return
    }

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
      <header className="applications-heading">
        <div className="applications-heading-copy">
          <p className="page-eyebrow">Your workspace</p>
          <h1>Applications</h1>
          <p className="applications-subtitle">
            Keep track of every opportunity, from application to outcome.
          </p>
        </div>

        <button
          className="primary-button applications-add-button"
          type="button"
          onClick={openCreate}
        >
          <span aria-hidden="true">+</span>
          Add application
        </button>
      </header>

      <div className="applications-summary" aria-live="polite">
        <div>
          <strong>{pagination.total}</strong>
          <span>
            {pagination.total === 1 ? ' application' : ' applications'}
            {hasActiveFilters ? ' found' : ' tracked'}
          </span>
        </div>
        {hasActiveFilters && <span className="filter-active-label">Filters active</span>}
      </div>

      {notice && <div className="content-success" role="status">{notice}</div>}
      {error && <div className="content-error" role="alert">{error}</div>}

      <section className="application-toolbar" aria-label="Application search and filters">
        <div className="toolbar-title">
          <div>
            <h2>All opportunities</h2>
            <p>Search and organize your applications.</p>
          </div>
        </div>

        <div className="application-toolbar-controls">
          <div className="search-field">
            <label htmlFor="application-search">Search applications</label>
            <div className="application-search-control">
              <span aria-hidden="true">⌕</span>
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
              <option value="Applied">Applied</option>
              <option value="Interview">Interview</option>
              <option value="Selected">Selected</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="sort-filter">Sort by date</label>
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

          {hasActiveFilters && (
            <button
              className="clear-filters-button"
              type="button"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {loading ? (
        <div className="content-loading" role="status">
          Loading applications…
        </div>
      ) : applications.length === 0 ? (
        <div className="applications-empty-state">
          <div className="empty-state-icon" aria-hidden="true">
            {hasActiveFilters ? '⌕' : '+'}
          </div>
          <h2>
            {hasActiveFilters ? 'No matching applications' : 'Your job tracker starts here'}
          </h2>
          <p>
            {hasActiveFilters
              ? 'We could not find applications matching your current search and filters. Try adjusting them.'
              : 'Keep your job search organized. Add your first opportunity to start tracking your progress.'}
          </p>

          {hasActiveFilters ? (
            <button
              className="secondary-button"
              type="button"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          ) : (
            <button
              className="primary-button"
              type="button"
              onClick={openCreate}
            >
              <span aria-hidden="true">+</span>
              Add your first application
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="application-table-wrap">
            <table className="application-table">
              <caption className="sr-only">
                Your job applications and their current status
              </caption>
              <thead>
                <tr>
                  <th scope="col">Company / Position</th>
                  <th scope="col">Status</th>
                  <th scope="col">Location</th>
                  <th scope="col">Job type</th>
                  <th scope="col">Applied date</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {applications.map((application) => (
                  <tr key={application.id}>
                    <td>
                      <div className="application-company-cell">
                        <div className="company-avatar" aria-hidden="true">
                          {getCompanyInitial(application.company)}
                        </div>
                        <div className="application-company-copy">
                          <strong>{application.company}</strong>
                          <span>{application.position}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={getStatusClass(application.status)}>
                        {application.status}
                      </span>
                    </td>
                    <td>{application.location || '—'}</td>
                    <td>{application.jobType || '—'}</td>
                    <td>{formatDate(application.appliedDate)}</td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          onClick={() => openEdit(application)}
                          aria-label={`Edit ${application.company} application`}
                        >
                          Edit
                        </button>
                        <button
                          className="delete-action"
                          type="button"
                          onClick={() => handleDelete(application)}
                          aria-label={`Delete ${application.company} application`}
                        >
                          Delete
                        </button>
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
                  <div className="company-avatar" aria-hidden="true">
                    {getCompanyInitial(application.company)}
                  </div>

                  <div className="application-company-copy">
                    <h2>{application.company}</h2>
                    <p>{application.position}</p>
                  </div>

                  <span className={getStatusClass(application.status)}>
                    {application.status}
                  </span>
                </div>

                <dl>
                  <div>
                    <dt>Location</dt>
                    <dd>{application.location || '—'}</dd>
                  </div>
                  <div>
                    <dt>Job type</dt>
                    <dd>{application.jobType || '—'}</dd>
                  </div>
                  <div>
                    <dt>Applied</dt>
                    <dd>{formatDate(application.appliedDate)}</dd>
                  </div>
                </dl>

                <div className="card-actions">
                  <button
                    type="button"
                    onClick={() => openEdit(application)}
                    aria-label={`Edit ${application.company} application`}
                  >
                    Edit
                  </button>
                  <button
                    className="delete-action"
                    type="button"
                    onClick={() => handleDelete(application)}
                    aria-label={`Delete ${application.company} application`}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {pagination.pages > 1 && (
        <nav className="pagination" aria-label="Application pages">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            <span aria-hidden="true">←</span>
            <span>Previous</span>
          </button>

          <span>
            Page {pagination.page} of {pagination.pages}
          </span>

          <button
            type="button"
            disabled={page >= pagination.pages}
            onClick={() => setPage((current) => current + 1)}
          >
            <span>Next</span>
            <span aria-hidden="true">→</span>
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
