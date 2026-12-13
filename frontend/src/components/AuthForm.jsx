import { useContext, useState } from 'react'
import { AuthContext } from '../AuthContext.jsx'
import PasswordStrength from './PasswordStrength.jsx'

const AuthForm = ({ notice = '' }) => {
  const { authenticate } = useContext(AuthContext)
  const [mode, setMode] = useState('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isRegistering = mode === 'register'

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setError('')
    setFieldErrors({})
    setTermsAccepted(false)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setFieldErrors({})

    const normalizedEmail = email.trim()
    const normalizedName = fullName.trim()
    const normalizedPhone = phone.trim()
    const nextFieldErrors = {}

    if (isRegistering && (normalizedName.length < 2 || normalizedName.length > 100)) {
      nextFieldErrors.fullName = 'Enter a name between 2 and 100 characters.'
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      nextFieldErrors.email = 'Enter a valid email address.'
    }
    if (isRegistering && !/^\+[1-9]\d{0,14}$/.test(normalizedPhone)) {
      nextFieldErrors.phone = 'Use international format, for example +919876543210.'
    }
    if (password.length < 8) {
      nextFieldErrors.password = 'Password must be at least 8 characters.'
    } else if (new TextEncoder().encode(password).length > 72) {
      nextFieldErrors.password = 'Password must not exceed 72 bytes.'
    }
    if (isRegistering && password !== confirmPassword) {
      nextFieldErrors.confirmPassword = 'Passwords do not match.'
    }
    if (isRegistering && !termsAccepted) {
      nextFieldErrors.termsAccepted = 'You must accept the Terms of Service and Privacy Policy.'
    }

    if (Object.keys(nextFieldErrors).length) {
      setFieldErrors(nextFieldErrors)
      return
    }

    setIsSubmitting(true)
    try {
      const credentials = isRegistering
        ? { fullName: normalizedName, email: normalizedEmail, phone: normalizedPhone, password }
        : { email: normalizedEmail, password }
      await authenticate(mode, credentials)
    } catch (requestError) {
      const nextErrors = {}
      for (const item of requestError.errors || []) {
        if (item.field) nextErrors[item.field] = item.message
      }
      setFieldErrors(nextErrors)
      setError(Object.keys(nextErrors).length
        ? ''
        : requestError.message || 'Something went wrong. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-intro" aria-label="About ApplyFlow">
        <div className="auth-brand">
          <span className="brand-mark" aria-hidden="true">A</span>
          <span>ApplyFlow</span>
        </div>
        <p className="auth-eyebrow">A clearer path to your next role</p>
        <h1>Make your job search <span>move forward.</span></h1>
        <p className="auth-intro-copy">
          Keep every opportunity organized and focus on the next step in your career.
        </p>
        <p className="auth-intro-note">Your job search, thoughtfully organized.</p>
      </section>

      <section className="auth-card" aria-labelledby="auth-title">
        <header className="auth-card-heading">
          <p className="auth-eyebrow">Your workspace</p>
          <h2 id="auth-title">{isRegistering ? 'Create your account' : 'Welcome back'}</h2>
          <p>
            {isRegistering
              ? 'Start organizing your job search in one place.'
              : 'Sign in to continue to ApplyFlow.'}
          </p>
        </header>

        <div className="auth-mode-switch" role="group" aria-label="Choose sign-in mode">
          {['login', 'register'].map((option) => (
            <button
              key={option}
              type="button"
              disabled={isSubmitting}
              onClick={() => switchMode(option)}
              aria-pressed={mode === option}
              className="auth-mode-button"
            >
              {option === 'login' ? 'Log in' : 'Create account'}
            </button>
          ))}
        </div>

        {notice && <p className="auth-notice" role="status">{notice}</p>}
        {error && <p className="auth-error" role="alert">{error}</p>}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {isRegistering && (
            <div className="auth-field">
              <label className="auth-label" htmlFor="fullName">Full name</label>
              <input
                className="auth-input"
                id="fullName"
                name="fullName"
                type="text"
                autoComplete="name"
                maxLength={100}
                required
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={fieldErrors.fullName ? 'fullName-error' : undefined}
                placeholder="Your name"
              />
              {fieldErrors.fullName && (
                <span className="auth-field-error" id="fullName-error">{fieldErrors.fullName}</span>
              )}
            </div>
          )}

          <div className="auth-field">
            <label className="auth-label" htmlFor="email">Email address</label>
            <input
              className="auth-input"
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'email-error' : undefined}
              placeholder="you@example.com"
            />
            {fieldErrors.email && (
              <span className="auth-field-error" id="email-error">{fieldErrors.email}</span>
            )}
          </div>

          {isRegistering && (
            <div className="auth-field">
              <label className="auth-label" htmlFor="phone">Phone number</label>
              <input
                className="auth-input"
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                aria-invalid={Boolean(fieldErrors.phone)}
                aria-describedby={fieldErrors.phone ? 'phone-error' : 'phone-hint'}
                placeholder="+919876543210"
              />
              <span className="password-strength-hint" id="phone-hint">
                Include your country code in international format.
              </span>
              {fieldErrors.phone && (
                <span className="auth-field-error" id="phone-error">{fieldErrors.phone}</span>
              )}
            </div>
          )}

          <div className="auth-field">
            <label className="auth-label" htmlFor="password">Password</label>
            <div className="password-input-wrap">
              <input
                className="auth-input"
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isRegistering ? 'new-password' : 'current-password'}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={[
                  fieldErrors.password ? 'password-error' : '',
                  isRegistering ? 'password-guidance' : '',
                ].filter(Boolean).join(' ') || undefined}
                placeholder="Enter your password"
              />
              <button
                className="password-visibility-button"
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {fieldErrors.password && (
              <span className="auth-field-error" id="password-error">{fieldErrors.password}</span>
            )}
            {isRegistering && <PasswordStrength password={password} />}
          </div>

          {isRegistering && (
            <>
              <div className="auth-field">
                <label className="auth-label" htmlFor="confirmPassword">Confirm password</label>
                <div className="password-input-wrap">
                  <input
                    className="auth-input"
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.confirmPassword)}
                    aria-describedby={fieldErrors.confirmPassword ? 'confirmPassword-error' : undefined}
                    placeholder="Re-enter your password"
                  />
                  <button
                    className="password-visibility-button"
                    type="button"
                    onClick={() => setShowConfirmPassword((visible) => !visible)}
                    aria-label={showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'}
                  >
                    {showConfirmPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {fieldErrors.confirmPassword && (
                  <span className="auth-field-error" id="confirmPassword-error">
                    {fieldErrors.confirmPassword}
                  </span>
                )}
              </div>

              <div className="auth-field">
                <label className="terms-row">
                  <input
                    name="termsAccepted"
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(event) => setTermsAccepted(event.target.checked)}
                    aria-invalid={Boolean(fieldErrors.termsAccepted)}
                    aria-describedby={fieldErrors.termsAccepted ? 'terms-error' : undefined}
                  />
                  <span>I agree to the Terms of Service and Privacy Policy.</span>
                </label>
                {fieldErrors.termsAccepted && (
                  <span className="auth-field-error" id="terms-error">{fieldErrors.termsAccepted}</span>
                )}
              </div>
            </>
          )}

          <button className="auth-submit" type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
            {isSubmitting && <span className="auth-submit-spinner" aria-hidden="true" />}
            {isSubmitting
              ? isRegistering ? 'Creating account…' : 'Signing in…'
              : isRegistering ? 'Create account' : 'Log in'}
          </button>
        </form>

        <p className="auth-security-note">
          Your session is stored for this browser tab. JavaScript on this page can access it, so a cross-site scripting (XSS) vulnerability could expose it.
        </p>
      </section>
    </main>
  )
}

export default AuthForm
