import { useContext, useState } from 'react'
import { AuthContext } from '../AuthContext.jsx'
import { createApplication, updateApplication } from '../api.js'

const emptyForm = {
  company: '',
  position: '',
  location: '',
  status: 'Applied',
  jobType: '',
  salary: '',
  jobUrl: '',
  appliedDate: '',
  notes: '',
}

const ApplicationForm = ({ application, onClose, onSaved }) => {
  const { token, logout } = useContext(AuthContext)
  const [form, setForm] = useState(application
    ? {
        company: application.company || '',
        position: application.position || '',
        location: application.location || '',
        status: application.status || 'Applied',
        jobType: application.jobType || '',
        salary: application.salary ?? '',
        jobUrl: application.jobUrl || '',
        appliedDate: application.appliedDate?.slice(0, 10) || '',
        notes: application.notes || '',
      }
    : emptyForm)
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFieldErrors({})
    setError('')

    const nextErrors = {}
    if (!form.company.trim()) nextErrors.company = 'Company is required.'
    if (!form.position.trim()) nextErrors.position = 'Position is required.'
    if (form.jobUrl && !/^https?:\/\/.+/i.test(form.jobUrl)) {
      nextErrors.jobUrl = 'Job URL must be a valid HTTP or HTTPS URL.'
    }
    if (Object.keys(nextErrors).length) {
      setFieldErrors(nextErrors)
      return
    }

    const body = {
      company: form.company.trim(),
      position: form.position.trim(),
      location: form.location.trim(),
      status: form.status,
      jobUrl: form.jobUrl.trim(),
      notes: form.notes.trim(),
    }
    if (form.jobType) body.jobType = form.jobType
    if (form.salary !== '') body.salary = Number(form.salary)
    if (form.appliedDate) body.appliedDate = form.appliedDate

    setSaving(true)
    try {
      if (application) {
        await updateApplication(token, application.id, body)
      } else {
        await createApplication(token, body)
      }
      onSaved(application ? 'Application updated.' : 'Application added.')
    } catch (requestError) {
      if (requestError.status === 401) {
        logout()
        return
      }
      const nextFieldErrors = {}
      for (const item of requestError.errors || []) {
        if (item.field) nextFieldErrors[item.field] = item.message
      }
      setFieldErrors(nextFieldErrors)
      if (!Object.keys(nextFieldErrors).length) {
        setError(requestError.message || 'Could not save the application.')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) onClose()
    }}>
      <section className="application-modal" role="dialog" aria-modal="true" aria-labelledby="application-form-title">
        <header className="modal-header">
          <div>
            <p className="page-eyebrow">{application ? 'Update details' : 'New opportunity'}</p>
            <h2 id="application-form-title">{application ? 'Edit application' : 'Add application'}</h2>
          </div>
          <button className="modal-close" type="button" disabled={saving} onClick={onClose} aria-label="Close form">
            ×
          </button>
        </header>

        {error && <div className="content-error" role="alert">{error}</div>}

        <form className="application-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="company">Company *</label>
              <input id="company" name="company" value={form.company} onChange={updateField} aria-invalid={Boolean(fieldErrors.company)} />
              {fieldErrors.company && <span className="auth-field-error">{fieldErrors.company}</span>}
            </div>
            <div className="form-field">
              <label htmlFor="position">Position *</label>
              <input id="position" name="position" value={form.position} onChange={updateField} aria-invalid={Boolean(fieldErrors.position)} />
              {fieldErrors.position && <span className="auth-field-error">{fieldErrors.position}</span>}
            </div>
            <div className="form-field">
              <label htmlFor="location">Location</label>
              <input id="location" name="location" value={form.location} onChange={updateField} />
            </div>
            <div className="form-field">
              <label htmlFor="status">Status</label>
              <select id="status" name="status" value={form.status} onChange={updateField}>
                <option>Applied</option>
                <option>Interview</option>
                <option>Selected</option>
                <option>Rejected</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="jobType">Job type</label>
              <select id="jobType" name="jobType" value={form.jobType} onChange={updateField}>
                <option value="">Not specified</option>
                <option>Full-time</option>
                <option>Internship</option>
                <option>Contract</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="salary">Salary</label>
              <input id="salary" name="salary" type="number" min="0" step="1" value={form.salary} onChange={updateField} />
            </div>
            <div className="form-field">
              <label htmlFor="jobUrl">Job URL</label>
              <input id="jobUrl" name="jobUrl" type="url" value={form.jobUrl} onChange={updateField} aria-invalid={Boolean(fieldErrors.jobUrl)} />
              {fieldErrors.jobUrl && <span className="auth-field-error">{fieldErrors.jobUrl}</span>}
            </div>
            <div className="form-field">
              <label htmlFor="appliedDate">Applied date</label>
              <input id="appliedDate" name="appliedDate" type="date" value={form.appliedDate} onChange={updateField} />
            </div>
            <div className="form-field form-field-wide">
              <label htmlFor="notes">Notes</label>
              <textarea id="notes" name="notes" rows="4" value={form.notes} onChange={updateField} />
            </div>
          </div>

          <footer className="modal-actions">
            <button className="secondary-button" type="button" disabled={saving} onClick={onClose}>Cancel</button>
            <button className="primary-button" type="submit" disabled={saving}>
              {saving ? 'Saving…' : application ? 'Save changes' : 'Add application'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

export default ApplicationForm
