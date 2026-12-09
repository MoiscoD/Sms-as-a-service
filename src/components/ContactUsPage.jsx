import { useState } from 'react'
import api from '../api'
import { getErrorMessage } from './utils'

export default function ContactUsPage() {
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')

    try {
      const { data } = await api.post('/support/complaints', form)
      setNotice(data.message)
      setForm({ name: '', email: '', message: '' })
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="contact-page">
      <header className="contact-page-header">
        <a className="brand" href="/" aria-label="Dar Elmer home">
          <img className="brand-logo" src="/dar-elmers-icon.png" alt="" />
          <span className="brand-name">Dar Elmer’s<small>Digital Services</small></span>
        </a>
        <a className="contact-back-link" href="/">← Back to website</a>
      </header>
      <section className="contact-card">
        <p className="eyebrow">CUSTOMER SUPPORT</p>
        <h1>Contact us</h1>
        <p className="muted">Tell us what happened and our team will review your complaint.</p>
        <form className="form-stack contact-form" onSubmit={submit}>
          <label>
            Your name
            <input name="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required minLength={2} maxLength={150} autoComplete="name" />
          </label>
          <label>
            Email address
            <input type="email" name="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required maxLength={255} autoComplete="email" />
          </label>
          <label>
            Complaint message
            <textarea name="message" value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} required minLength={10} maxLength={5000} rows={7} />
          </label>
          {error && <p className="inline-message error-message" role="alert">{error}</p>}
          {notice && <p className="inline-message success-message" role="status">{notice}</p>}
          <button className="button button-primary button-wide" disabled={busy}>
            {busy ? 'Sending…' : 'Send complaint'}
          </button>
        </form>
      </section>
    </main>
  )
}
