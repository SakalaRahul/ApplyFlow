const PasswordStrength = ({ password }) => {
  const checks = [
    password.length >= 8,
    password.length >= 12,
    /[A-Z]/.test(password),
    /\d/.test(password),
    /[^a-zA-Z0-9]/.test(password),
  ]
  const score = password ? checks.filter(Boolean).length : 0
  const labels = ['No password yet', 'Low', 'Fair', 'Good', 'Strong', 'Very strong']
  const strength = labels[score]

  return (
    <div className="password-strength" id="password-guidance" aria-live="polite">
      <div
        className="password-strength-bars"
        role="meter"
        aria-label="Informational password strength"
        aria-valuemin={0}
        aria-valuemax={5}
        aria-valuenow={score}
        aria-valuetext={strength}
        style={{ '--strength-color': score < 2 ? 'var(--color-danger)' : score < 4 ? 'var(--color-warning)' : 'var(--color-success)' }}
      >
        {checks.map((_, index) => (
          <span
            className="password-strength-bar"
            data-active={index < score}
            key={index}
          />
        ))}
      </div>
      <span className="password-strength-label">{strength}</span>
      <p className="password-strength-hint">
        Informational only. Passwords must be 8–72 UTF-8 bytes.
      </p>
    </div>
  )
}

export default PasswordStrength
