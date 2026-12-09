import { useState } from 'react'
import api from '../api'
import { getErrorMessage } from './utils'

export default function EmailVerificationBanner({ email }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const resend = async () => {
    setBusy(true)
    setMessage('')
    setError('')
    try {
      const { data } = await api.post('/auth/resend-verification', { email })
      setMessage(data.message)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="verification-banner" aria-live="polite">
      <div>
        <strong>Verify your email to unlock services</strong>
        <p>Your dashboard is available. Contacts, campaigns, SMS, and wallet actions unlock after you confirm {email}.</p>
        {message && <p className="verification-banner-message">{message}</p>}
        {error && <p className="verification-banner-error">{error}</p>}
      </div>
      <button className="button button-secondary" type="button" onClick={resend} disabled={busy}>
        {busy ? 'Sending…' : 'Resend verification email'}
      </button>
    </section>
  )
}
