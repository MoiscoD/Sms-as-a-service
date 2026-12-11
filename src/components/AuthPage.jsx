import { useEffect, useState } from 'react'
import api from '../api'
import { getErrorMessage } from './utils'

export function AuthProcessingOverlay({ label }) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  return (
    <div className="auth-processing-overlay" role="status" aria-live="polite" aria-label={label}>
      <div className="auth-processing-mark" aria-hidden="true">
        <span className="auth-processing-ring" />
        <img src="/dar-elmers-icon.png" alt="" />
      </div>
      <span className="auth-processing-label">{label}</span>
    </div>
  )
}

export default function AuthPage({
  initialMode = 'login',
  onAuthenticated,
  onBack,
  resetToken = '',
  socialSignup,
  initialEmail = '',
  initialNotice = '',
  initialError = '',
}) {
  const [mode, setMode] = useState(initialMode)
  const [form, setForm] = useState({ name: '', email: initialEmail, phone: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [processingAuth, setProcessingAuth] = useState(false)
  const [error, setError] = useState(initialError)
  const [notice, setNotice] = useState(initialNotice)
  const [unverifiedEmail, setUnverifiedEmail] = useState(initialEmail)

  const update = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape' && !busy) onBack()
    }

    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [busy, onBack])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  const resendVerification = async (email) => {
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post('/auth/resend-verification', { email })
      setNotice(data.message)
      setUnverifiedEmail('')
      setMode('verification-sent')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  const beginSocialAuth = (provider) => {
    const apiBase = api.defaults.baseURL.replace(/\/$/, '')
    setProcessingAuth(true)
    setBusy(true)
    window.location.assign(`${apiBase}/auth/oauth/${provider}`)
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    const authenticating = ['login', 'register', 'social-phone'].includes(mode)
    setProcessingAuth(authenticating)

    try {
      if (mode === 'social-phone') {
        const { data } = await api.post('/auth/oauth/complete', {
          code: socialSignup.code,
          phone: form.phone,
        })
        onAuthenticated(data)
      } else if (mode === 'register') {
        const { data } = await api.post('/auth/register', form)
        setUnverifiedEmail(form.email)
        setMode('verification-sent')
        setNotice(data.message)
      } else if (mode === 'forgot') {
        const { data } = await api.post('/auth/forgot-password', { email: form.email })
        setNotice(data.message)
      } else if (mode === 'reset') {
        const { data } = await api.post('/auth/reset-password', {
          token: resetToken,
          password: form.password,
        })
        setMode('login')
        setNotice(data.message)
      } else {
        const { data } = await api.post('/auth/login', form)
        onAuthenticated(data)
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError))
      if (requestError.response?.data?.email) {
        setUnverifiedEmail(requestError.response.data.email)
      }
      if (requestError.response?.data?.code === 'EMAIL_NOT_VERIFIED') {
        setUnverifiedEmail(requestError.response.data.email || form.email)
      }
    } finally {
      setBusy(false)
      setProcessingAuth(false)
    }
  }

  const isAccountForm = mode === 'login' || mode === 'register'
  const title = {
    login: 'Welcome back',
    register: 'Create your account',
    forgot: 'Forgot your password?',
    reset: 'Choose a new password',
    'social-phone': 'Finish creating your account',
    'verification-sent': 'Check your email',
  }[mode]

  return (
    <div
      className="auth-page"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onBack()
      }}
    >
      <section
        className="auth-card auth-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        aria-describedby="auth-description"
      >
        <button className="auth-close" type="button" onClick={onBack} aria-label="Close sign-in">×</button>
        <a
          className="brand auth-brand"
          href="#"
          aria-label="Dar Elmer home"
          onClick={(event) => {
            event.preventDefault()
            onBack()
          }}
        >
          <img className="brand-logo" src="/dar-elmers-icon.png" alt="" />
          <span className="brand-name">Dar Elmer’s<small>Digital Services</small></span>
        </a>
        <p className="eyebrow">SMS CAMPAIGN WORKSPACE</p>
        <h1 id="auth-title">{title}</h1>
        <p className="muted" id="auth-description">
          {mode === 'login' && 'Sign in to manage your contacts and campaigns.'}
          {mode === 'register' && 'Get started with your messaging workspace.'}
          {mode === 'forgot' && 'Enter your email and we’ll send a secure password reset link.'}
          {mode === 'reset' && 'Your new password must be at least 8 characters.'}
          {mode === 'social-phone' && `Enter a unique 11-digit phone number for your account. Signed in as ${socialSignup?.email || ''}.`}
          {mode === 'verification-sent' && (notice || 'You can sign in now. Verify your email address to unlock services.')}
        </p>

        {mode !== 'verification-sent' && (
          <form className="form-stack auth-form" onSubmit={submit}>
            {mode === 'register' && (
              <>
                <label>
                  Full name
                  <input name="name" value={form.name} onChange={update} required autoComplete="name" />
                </label>
                <label>
                  Phone number
                  <input name="phone" value={form.phone} onChange={update} required autoComplete="tel" />
                </label>
              </>
            )}
            {mode === 'social-phone' && (
              <label>
                Phone number (11 digits)
                <input name="phone" type="tel" inputMode="numeric" pattern="[0-9]{11}" minLength={11} maxLength={11} title="Enter exactly 11 digits." value={form.phone} onChange={update} required autoComplete="tel" />
              </label>
            )}
            {(mode === 'login' || mode === 'register' || mode === 'forgot') && (
              <label>
                Email address
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={update}
                  required
                  autoComplete="email"
                />
              </label>
            )}
            {(mode === 'login' || mode === 'register' || mode === 'reset') && (
              <label>
                {mode === 'reset' ? 'New password' : 'Password'}
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={update}
                  required
                  minLength={mode === 'login' ? undefined : 8}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
              </label>
            )}
            {error && <p className="inline-message error-message">{error}</p>}
            {notice && <p className="inline-message success-message">{notice}</p>}
            {unverifiedEmail && (
              <button
                type="button"
                className="auth-inline-link"
                disabled={busy}
                onClick={() => resendVerification(unverifiedEmail)}
              >
                Resend verification email
              </button>
            )}
            <button className="button button-primary button-wide" disabled={busy}>
              {busy ? 'Please wait…' : {
                login: 'Sign in',
                register: 'Create account',
                forgot: 'Send reset link',
                reset: 'Update password',
                'social-phone': 'Continue',
              }[mode]}
            </button>
          </form>
        )}

        {isAccountForm && (
          <>
            <div className="auth-divider"><span>or continue with</span></div>
            <div className="auth-social-list">
              <button type="button" className="auth-social-button" onClick={() => beginSocialAuth('google')}>
                <span className="auth-provider-icon google-icon" aria-hidden="true">
                  <svg viewBox="0 0 48 48" focusable="false">
                    <path fill="#4285F4" d="M43.611 20.083H42V20H24v8h11.303C33.654 32.659 29.223 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c2.985 0 5.71 1.125 7.793 2.957l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
                    <path fill="#34A853" d="M6.306 14.691l6.571 4.819C14.461 15.108 18.961 12 24 12c2.985 0 5.71 1.125 7.793 2.957l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
                    <path fill="#FBBC05" d="M24 44c5.173 0 9.533-1.707 12.711-4.627l-6.12-5.192C28.923 35.653 26.657 36 24 36c-5.202 0-9.613-3.317-11.283-7.946l-6.522 5.025C9.858 39.399 16.354 44 24 44z" />
                    <path fill="#EA4335" d="M12.717 28.054A12.02 12.02 0 0 1 12 24c0-1.401.24-2.746.673-4.001l-6.571-5.308A19.93 19.93 0 0 0 4 24c0 3.223.764 6.267 2.118 8.946z" />
                  </svg>
                </span>Continue with Google
              </button>
              <button type="button" className="auth-social-button" onClick={() => beginSocialAuth('x')}>
                <span className="auth-provider-icon x-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" focusable="false">
                    <path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.7 5.7 22H2.6l7.3-8.3L2.1 2h6.5l4.4 6.7zm-1.1 17.9h1.7L7.6 4H5.8z" />
                  </svg>
                </span>Continue with X
              </button>
              <button type="button" className="auth-social-button" onClick={() => beginSocialAuth('microsoft')}>
                <span className="auth-provider-icon microsoft-icon" aria-hidden="true">M</span>Continue with Microsoft
              </button>
            </div>
          </>
        )}

        {mode === 'verification-sent' && (
          <div className="auth-verification-actions">
            {error && <p className="inline-message error-message">{error}</p>}
            {unverifiedEmail && (
              <button
                type="button"
                className="button button-secondary button-wide"
                disabled={busy}
                onClick={() => resendVerification(unverifiedEmail)}
              >
                {busy ? 'Sending…' : 'Resend verification email'}
              </button>
            )}
            <button type="button" className="button button-primary button-wide" onClick={() => {
              setMode('login')
              setError('')
              setNotice('')
            }}>
              Back to sign in
            </button>
          </div>
        )}

        {mode === 'login' && (
          <button type="button" className="auth-inline-link auth-forgot-link" onClick={() => {
            setMode('forgot')
            setError('')
            setNotice('')
          }}>
            Forgot password?
          </button>
        )}

        <p className="auth-switch">
          {mode === 'login' && <>New to Dar Elmer?{' '}
            <button type="button" className="text-button" onClick={() => {
              setMode('register')
              setError('')
              setNotice('')
            }}>Create an account</button>
          </>}
          {mode === 'register' && <>Already have an account?{' '}
            <button type="button" className="text-button" onClick={() => {
              setMode('login')
              setError('')
              setNotice('')
            }}>Sign in</button>
          </>}
          {(mode === 'forgot' || mode === 'reset') && <button type="button" className="text-button" onClick={() => {
            setMode('login')
            setError('')
            setNotice('')
          }}>Back to sign in</button>}
        </p>
      </section>
      {processingAuth && (
        <AuthProcessingOverlay
          label={mode === 'register' || mode === 'social-phone'
            ? 'Creating your account…'
            : 'Signing you in…'}
        />
      )}
    </div>
  )
}
