
import { useContext, useEffect, useRef, useState } from 'react'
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

  const companyInputRef = useRef(null)
  const modalRef = useRef(null)
  const previousFocusRef = useRef(null)

  useEffect(() => {
    previousFocusRef.current = document.activeElement
    companyInputRef.current?.focus()

    return () => previousFocusRef.current?.focus()
  }, [])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !saving) {
        onClose()
        return
      }

      if (event.key !== 'Tab') return

      const focusable = modalRef.current?.querySelectorAll(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)',
      )

      if (!focusable?.length) return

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

    document.addEventListener('keydown', handleKeyDown)

    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [saving, onClose])

  const updateField = (event) => {
    const { name, value } = event.target

    setForm((current) => ({
      ...current,
      [name]: value,
    }))

    setFieldErrors((current) => {
      if (!current[name]) return current

      const next = { ...current }
      delete next[name]
      return next
    })
  }

  const getFieldError = (name) => {
    if (!fieldErrors[name]) return null

    return (
      <span className="auth-field-error" id={`${name}-error`}>
        {fieldErrors[name]}
      </span>
    )
  }

  const getFieldProps = (name) => ({
    'aria-invalid': Boolean(fieldErrors[name]),
    'aria-describedby': fieldErrors[name] ? `${name}-error` : undefined,
  })

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFieldErrors({})
    setError('')

    const nextErrors = {}

    if (!form.company.trim()) {
      nextErrors.company = 'Company is required.'
    }

    if (!form.position.trim()) {
      nextErrors.position = 'Position is required.'
    }

    if (form.jobUrl && !/^https?:\/\/.+/i.test(form.jobUrl.trim())) {
      nextErrors.jobUrl = 'Job URL must be a valid HTTP or HTTPS URL.'
    }

    if (form.salary !== '' && (!Number.isFinite(Number(form.salary)) || Number(form.salary) < 0)) {
      nextErrors.salary = 'Salary must be a valid non-negative number.'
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
        if (item.field) {
          nextFieldErrors[item.field] = item.message
        }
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
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose()
        }
      }}
    >
      <section
        ref={modalRef}
        className="application-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="application-form-title"
        aria-describedby="application-form-description"
      >
        <header className="modal-header application-form-header">
          <div>
            <p className="page-eyebrow">
              {application ? 'UPDATE OPPORTUNITY' : 'NEW OPPORTUNITY'}
            </p>

            <h2 id="application-form-title">
              {application ? 'Edit application' : 'Add application'}
            </h2>

            <p id="application-form-description" className="application-form-description">
              {application
                ? 'Update the details and keep your job search organized.'
                : 'Add a new opportunity to your application tracker.'}
            </p>
          </div>

          <button
            className="modal-close"
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Close form"
          >
            ×
          </button>
        </header>

        {error && (
          <div className="content-error application-form-error" role="alert">
            {error}
          </div>
        )}

        <form
          className="application-form application-form-redesigned"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="application-form-content">

            <section className="application-form-section">
              <div className="application-form-section-heading">
                <div>
                  <h3>Opportunity</h3>
                  <p>Where are you applying?</p>
                </div>
                <span className="form-section-number">01</span>
              </div>

              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="company">Company <span>*</span></label>
                  <input
                    ref={companyInputRef}
                    id="company"
                    name="company"
                    value={form.company}
                    onChange={updateField}
                    placeholder="e.g. Google"
                    required
                    {...getFieldProps('company')}
                  />
                  {getFieldError('company')}
                </div>

                <div className="form-field">
                  <label htmlFor="position">Position <span>*</span></label>
                  <input
                    id="position"
                    name="position"
                    value={form.position}
                    onChange={updateField}
                    placeholder="e.g. Software Engineer"
                    required
                    {...getFieldProps('position')}
                  />
                  {getFieldError('position')}
                </div>

                <div className="form-field">
                  <label htmlFor="location">Location</label>
                  <input
                    id="location"
                    name="location"
                    value={form.location}
                    onChange={updateField}
                    placeholder="e.g. Bengaluru, India"
                    {...getFieldProps('location')}
                  />
                  {getFieldError('location')}
                </div>

                <div className="form-field">
                  <label htmlFor="jobUrl">Job URL</label>
                  <input
                    id="jobUrl"
                    name="jobUrl"
                    type="url"
                    value={form.jobUrl}
                    onChange={updateField}
                    placeholder="https://company.com/careers"
                    {...getFieldProps('jobUrl')}
                  />
                  {getFieldError('jobUrl')}
                </div>
              </div>
            </section>

            <section className="application-form-section">
              <div className="application-form-section-heading">
                <div>
                  <h3>Application details</h3>
                  <p>Track the current stage and job information.</p>
                </div>
                <span className="form-section-number">02</span>
              </div>

              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="status">Application status</label>
                  <select
                    id="status"
                    name="status"
                    value={form.status}
                    onChange={updateField}
                    {...getFieldProps('status')}
                  >
                    <option>Applied</option>
                    <option>Interview</option>
                    <option>Selected</option>
                    <option>Rejected</option>
                  </select>
                  {getFieldError('status')}
                </div>

                <div className="form-field">
                  <label htmlFor="jobType">Job type</label>
                  <select
                    id="jobType"
                    name="jobType"
                    value={form.jobType}
                    onChange={updateField}
                    {...getFieldProps('jobType')}
                  >
                    <option value="">Not specified</option>
                    <option>Full-time</option>
                    <option>Internship</option>
                    <option>Contract</option>
                  </select>
                  {getFieldError('jobType')}
                </div>

                <div className="form-field">
                  <label htmlFor="appliedDate">Applied date</label>
                  <input
                    id="appliedDate"
                    name="appliedDate"
                    type="date"
                    value={form.appliedDate}
                    onChange={updateField}
                    {...getFieldProps('appliedDate')}
                  />
                  {getFieldError('appliedDate')}
                </div>

                <div className="form-field">
                  <label htmlFor="salary">Salary</label>
                  <input
                    id="salary"
                    name="salary"
                    type="number"
                    min="0"
                    step="1"
                    value={form.salary}
                    onChange={updateField}
                    placeholder="e.g. 600000"
                    {...getFieldProps('salary')}
                  />
                  {getFieldError('salary')}
                </div>
              </div>
            </section>

            <section className="application-form-section application-notes-section">
              <div className="application-form-section-heading">
                <div>
                  <h3>Additional notes</h3>
                  <p>Keep useful reminders about this opportunity.</p>
                </div>
                <span className="form-section-number">03</span>
              </div>

              <div className="form-field">
                <label htmlFor="notes">Notes</label>
                <textarea
                  id="notes"
                  name="notes"
                  rows="4"
                  value={form.notes}
                  onChange={updateField}
                  placeholder="Add interview details, contact information, follow-up reminders..."
                  {...getFieldProps('notes')}
                />
                {getFieldError('notes')}
              </div>
            </section>

            <p className="application-form-required-note">
              <span>*</span> Required fields
            </p>
          </div>

          <footer className="modal-actions application-form-footer">
            <button
              className="secondary-button"
              type="button"
              disabled={saving}
              onClick={onClose}
            >
              Cancel
            </button>

            <button
              className="primary-button"
              type="submit"
              disabled={saving}
            >
              {saving
                ? 'Saving…'
                : application
                  ? 'Save changes'
                  : 'Add application'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

export default ApplicationForm
