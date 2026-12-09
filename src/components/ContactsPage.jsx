import { useState } from 'react'
import api from '../api'
import { filterContacts, getErrorMessage } from './utils'
import EmptyState from './EmptyState'
import PageIntro from './PageIntro'

export default function ContactsPage({ contacts = [], onRefresh, notify }) {
  const [form, setForm] = useState({ name: '', phone: '' })
  const [contactSearch, setContactSearch] = useState('')
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [importResult, setImportResult] = useState(null)
  const [error, setError] = useState('')

  const addContact = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.post('/contacts', form)
      setForm({ name: '', phone: '' })
      notify('Contact added.')
      await onRefresh()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  const importContacts = async (event) => {
    event.preventDefault()
    if (!file) return
    const body = new FormData()
    body.append('file', file)
    setBusy(true)
    setError('')
    setImportResult(null)
    try {
      const { data } = await api.post('/import/contacts', body)
      setImportResult(data)
      setFile(null)
      event.target.reset()
      notify(`${data.imported} contact${data.imported === 1 ? '' : 's'} imported.`)
      await onRefresh()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  const deleteContact = async (contact) => {
    if (!window.confirm(`Delete ${contact.name} from your contacts?`)) return
    setError('')
    try {
      await api.delete(`/contacts/${contact.id}`)
      notify('Contact deleted.')
      await onRefresh()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  const visibleContacts = filterContacts(contacts, contactSearch)

  return (
    <>
      <PageIntro eyebrow="YOUR AUDIENCE" title="Contacts" detail={`${contacts.length} contact${contacts.length === 1 ? '' : 's'} in your list.`} />
      {error && <p className="inline-message error-message">{error}</p>}
      <div className="split-layout">
        <section className="panel">
          <div className="panel-heading"><div><h3>Add a contact</h3><p className="muted">Add someone to your audience.</p></div></div>
          <form className="form-stack" onSubmit={addContact}>
            <label>Full name (optional)<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
            <label>Phone number<input type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} required /></label>
            <button className="button button-primary" disabled={busy}>Add contact</button>
          </form>
          <div className="section-divider" />
          <div className="panel-heading"><div><h3>Import contacts</h3><p className="muted">Upload CSV, Excel, or vCard. Phone is required; name is optional.</p></div></div>
          <form className="form-stack" onSubmit={importContacts}>
            <label className="file-drop">
              <span className="upload-icon">↑</span>
              <span>{file ? file.name : 'Choose a CSV, Excel, or vCard file'}</span>
              <small>Include a phone/number column; a name column is optional. Max 5 MB.</small>
              <input
                type="file"
                accept=".csv,.xls,.xlsx,.vcf,.vcard"
                onChange={(event) => setFile(event.target.files?.[0] || null)}
              />
            </label>
            <button className="button button-secondary" disabled={!file || busy}>Import file</button>
          </form>
          {importResult && (
            <div className="import-summary">
              <strong>Import complete</strong>
              <span>{importResult.imported} imported · {importResult.skipped} skipped</span>
              {importResult.errors?.length > 0 && (
                <details><summary>View skipped rows</summary>
                  <ul>{importResult.errors.slice(0, 10).map((item, index) => <li key={`${item.phone}-${index}`}>{item.name || item.phone || 'Row'}: {item.reason}</li>)}</ul>
                </details>
              )}
            </div>
          )}
        </section>

        <section className="panel contact-list-panel">
          <div className="panel-heading"><div><h3>All contacts</h3><p className="muted">Your saved recipients.</p></div><span className="count-pill">{contacts.length}</span></div>
          {contacts.length > 0 && (
            <label className="contact-search-field">
              <span className="sr-only">Search contacts by name or phone number</span>
              <input className="contact-search-input" type="search" value={contactSearch} onChange={(event) => setContactSearch(event.target.value)} placeholder="Search by name or phone number" />
            </label>
          )}
          {contacts.length ? (
            visibleContacts.length ? <div className="contact-list">
              {visibleContacts.map((contact) => (
                <div className="contact-row" key={contact.id}>
                  <div className="avatar">{(contact.name || '?').charAt(0).toUpperCase()}</div>
                  <div className="contact-info"><strong>{contact.name}</strong><span>{contact.phone}</span></div>
                  <button className="icon-button danger-hover" aria-label={`Delete ${contact.name}`} title="Delete contact" onClick={() => deleteContact(contact)}>×</button>
                </div>
              ))}
            </div> : <EmptyState title="No matching contacts" detail="Try another name or phone number." />
          ) : <EmptyState title="No contacts yet" detail="Add a contact or import a list to get started." />}
        </section>
      </div>
    </>
  )
}
