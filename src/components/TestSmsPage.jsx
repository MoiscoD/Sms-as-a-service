import { useState } from 'react'
import api from '../api'
import { getErrorMessage } from './utils'
import PageIntro from './PageIntro'

export default function TestSmsPage({ notify }) {
  const [form, setForm] = useState({ phone: '', message: '' })
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const sendTest = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setResult(null)
    try {
      const { data } = await api.post('/sms/test', form)
      setResult(data)
      notify('Test SMS request sent.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageIntro eyebrow="CHECK YOUR SMS SETUP" title="Test SMS" detail="Send a single test message through the configured SMS provider." />
      {error && <p className="inline-message error-message">{error}</p>}
      <section className="panel test-sms-panel">
        <div className="panel-heading"><div><h3>Send a test message</h3><p className="muted">Uses the SMS API that was configured.</p></div></div>
        <form className="form-stack" onSubmit={sendTest}>
          <label>Recipient phone number<input type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} required placeholder="+234…" /></label>
          <label>Message<textarea rows="4" value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} required placeholder="Write a short test message…" /></label>
          <button className="button button-primary" disabled={busy}>{busy ? 'Sending…' : 'Send test SMS'}</button>
        </form>
        {result && <div className="test-result"><strong>{result.message}</strong><pre>{JSON.stringify(result.data, null, 2)}</pre></div>}
      </section>
    </>
  )
}
