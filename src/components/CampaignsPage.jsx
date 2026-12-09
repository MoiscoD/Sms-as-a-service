import { useCallback, useEffect, useState } from 'react'
import api from '../api'
import { currency, filterContacts, getErrorMessage } from './utils'
import EmptyState from './EmptyState'
import PageIntro from './PageIntro'
import StatusBadge from './StatusBadge'

export default function CampaignsPage({ data, onRefresh, notify, draftSaverRef }) {
  const campaigns = data?.campaigns || []
  const contacts = data?.contacts || []
  const [form, setForm] = useState({ name: '', senderId: 'DarElmer', message: '' })
  const [manualNumbers, setManualNumbers] = useState('')
  const [recipientFile, setRecipientFile] = useState(null)
  const [fileInputKey, setFileInputKey] = useState(0)
  const [importResult, setImportResult] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [busy, setBusy] = useState(false)
  const [campaignAction, setCampaignAction] = useState('')
  const [editingCampaignId, setEditingCampaignId] = useState(null)
  const [error, setError] = useState('')
  const [details, setDetails] = useState(null)
  const [recipientCampaign, setRecipientCampaign] = useState(null)
  const [recipientSelection, setRecipientSelection] = useState([])
  const [contactSearch, setContactSearch] = useState('')
  const [recipientContactSearch, setRecipientContactSearch] = useState('')

  const visibleContacts = filterContacts(contacts, contactSearch)
  const visibleRecipientContacts = filterContacts(contacts, recipientContactSearch)
  const hasProcessingCampaign = campaigns.some((campaign) => campaign.status === 'processing')

  useEffect(() => {
    if (!hasProcessingCampaign) return undefined

    const timer = window.setInterval(() => {
      onRefresh()
    }, 15000)

    return () => window.clearInterval(timer)
  }, [hasProcessingCampaign, onRefresh])

  const saveDraftOnIdle = useCallback(async () => {
    if (!form.message.trim()) return null

    const name = form.name.trim() || 'Auto-saved campaign draft'
    const campaignDetails = {
      name,
      senderId: form.senderId,
      message: form.message,
    }

    if (editingCampaignId) {
      await api.put(`/campaigns/${editingCampaignId}`, campaignDetails)
      return { campaignId: editingCampaignId, name }
    }

    const body = new FormData()
    body.append('name', name)
    body.append('senderId', form.senderId)
    body.append('message', form.message)
    body.append('manualNumbers', manualNumbers)
    body.append('contactIds', JSON.stringify(selectedIds))
    if (recipientFile) body.append('file', recipientFile)

    const { data: created } = await api.post('/campaigns', body)
    return { campaignId: created.campaignId, name }
  }, [editingCampaignId, form, manualNumbers, recipientFile, selectedIds])

  useEffect(() => {
    if (!draftSaverRef) return undefined
    draftSaverRef.current = saveDraftOnIdle
    return () => {
      if (draftSaverRef.current === saveDraftOnIdle) {
        draftSaverRef.current = null
      }
    }
  }, [draftSaverRef, saveDraftOnIdle])

  const toggleContact = (id) => {
    setSelectedIds((ids) => ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id])
  }

  const toggleRecipient = (id) => {
    setRecipientSelection((ids) => ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id])
  }

  const openRecipientPicker = (campaign) => {
    setRecipientCampaign(campaign)
    setRecipientSelection([])
    setRecipientContactSearch('')
    setError('')
  }

  const addRecipientsToDraft = async () => {
    if (!recipientCampaign || !recipientSelection.length) return
    setBusy(true)
    setError('')
    try {
      const { data: result } = await api.post(`/campaigns/${recipientCampaign.id}/recipients`, {
        contactIds: recipientSelection,
      })
      setRecipientCampaign(null)
      setRecipientSelection([])
      notify(`${result.added} recipient(s) added${result.skipped ? `; ${result.skipped} duplicate or unavailable contact(s) skipped` : ''}.`)
      await onRefresh()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  const editDraft = (campaign) => {
    setEditingCampaignId(campaign.id)
    setForm({
      name: campaign.name,
      senderId: campaign.sender_id || 'DarElmer',
      message: campaign.message,
    })
    setManualNumbers('')
    setRecipientFile(null)
    setSelectedIds([])
    setImportResult(null)
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const cancelEdit = () => {
    setEditingCampaignId(null)
    setForm({ name: '', senderId: 'DarElmer', message: '' })
    setManualNumbers('')
    setRecipientFile(null)
    setFileInputKey((key) => key + 1)
    setSelectedIds([])
  }

  const createCampaign = async (event) => {
    event.preventDefault()
    const sendImmediately = event.nativeEvent.submitter?.value === 'send'
    if (sendImmediately && !window.confirm(`Create and send "${form.name}" through Termii now? This sends real SMS messages and deducts the campaign cost from your wallet.`)) return

    setBusy(true)
    setCampaignAction(sendImmediately ? 'send' : 'draft')
    setError('')
    setImportResult(null)
    try {
      let created
      if (editingCampaignId) {
        const response = await api.put(`/campaigns/${editingCampaignId}`, {
          name: form.name,
          senderId: form.senderId,
          message: form.message,
        })
        created = { ...response.data, wasUpdate: true }
      } else {
        const body = new FormData()
        body.append('name', form.name)
        body.append('senderId', form.senderId)
        body.append('message', form.message)
        body.append('manualNumbers', manualNumbers)
        body.append('contactIds', JSON.stringify(selectedIds))
        if (recipientFile) body.append('file', recipientFile)

        const response = await api.post('/campaigns', body)
        created = response.data
      }

      const campaignId = created.campaignId || editingCampaignId
      setImportResult(created)
      setEditingCampaignId(null)
      setForm({ name: '', senderId: 'DarElmer', message: '' })
      setManualNumbers('')
      setRecipientFile(null)
      setFileInputKey((key) => key + 1)
      setSelectedIds([])

      if (sendImmediately) {
        try {
          const { data: result } = await api.post(`/campaigns/${campaignId}/start`)
          notify(`Campaign submitted: ${result.delivered} delivered, ${result.pending} awaiting delivery, ${result.failed} failed. Wallet remaining: ${currency(result.remainingWalletBalance)}.`)
        } catch (sendError) {
          setError(`Draft saved, but sending failed: ${getErrorMessage(sendError)}`)
        }
      } else {
        notify(`${created.wasUpdate ? 'Draft updated' : 'Draft created'} with ${created.totalRecipients} recipient(s).`)
      }

      await onRefresh()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
      setCampaignAction('')
    }
  }

  const sendCampaign = async (campaign) => {
    if (!window.confirm(`Send "${campaign.name}" to ${campaign.total_recipients} recipient(s) using Termii? This sends real SMS messages and deducts the campaign cost from your wallet.`)) return
    setBusy(true)
    setError('')
    try {
      const { data: result } = await api.post(`/campaigns/${campaign.id}/start`)
      notify(`Campaign submitted: ${result.delivered} delivered, ${result.pending} awaiting delivery, ${result.failed} failed. Wallet remaining: ${currency(result.remainingWalletBalance)}.`)
      await onRefresh()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  const showMessages = async (campaign) => {
    setError('')
    try {
      const { data } = await api.get(`/campaigns/${campaign.id}/messages`)
      setDetails(data)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  return (
    <>
      <PageIntro eyebrow="SEND AT SCALE" title="Campaigns" detail="Campaigns with a message auto-save as drafts after 5 minutes of inactivity. Resume with Edit draft." />
      {error && <p className="inline-message error-message">{error}</p>}
      <div className="split-layout campaign-layout">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>{editingCampaignId ? 'Edit campaign draft' : 'Create a campaign'}</h3>
              <p className="muted">{editingCampaignId ? 'Update the message and sender. Existing recipients remain attached.' : 'Set the sender and message, then add contacts. Send now or save a draft.'}</p>
            </div>
            {editingCampaignId && <button className="text-button" type="button" onClick={cancelEdit}>Cancel edit</button>}
          </div>
          <form className="form-stack" onSubmit={createCampaign}>
            <label>Campaign name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
            <label>Sender ID<input value={form.senderId} onChange={(event) => setForm({ ...form, senderId: event.target.value })} maxLength={11} required /><small className="muted">Use a sender ID approved and active on your Termii account.</small></label>
            <label>Message<textarea rows="4" value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} required placeholder="Write the SMS you want to send…" /></label>
            {editingCampaignId ? (
              <p className="muted small-copy">To add more recipients, save the draft and use its Add recipients action.</p>
            ) : (
              <>
                <label className="file-drop">
                  <span className="upload-icon">↑</span>
                  <span>{recipientFile ? recipientFile.name : 'Import campaign recipients'}</span>
                  <small>CSV, Excel, or vCard · phone number required · name optional · max 5 MB</small>
                  <input
                    key={fileInputKey}
                    type="file"
                    accept=".csv,.xls,.xlsx,.vcf,.vcard"
                    onChange={(event) => setRecipientFile(event.target.files?.[0] || null)}
                  />
                </label>
                <label>Or enter phone numbers<textarea rows="3" value={manualNumbers} onChange={(event) => setManualNumbers(event.target.value)} placeholder="+2348012345678, +2348098765432" /><small className="muted">Separate numbers with commas or new lines. Names are optional.</small></label>
                <div className="recipient-picker">
                  <div className="recipient-heading"><strong>Or select saved contacts</strong><span>{selectedIds.length} selected</span></div>
                  {contacts.length ? (
                    <>
                      <input className="contact-search-input" type="search" aria-label="Search saved contacts by name or phone number" value={contactSearch} onChange={(event) => setContactSearch(event.target.value)} placeholder="Search by name or phone number" />
                      {visibleContacts.length ? <div className="recipient-options">
                        {visibleContacts.map((contact) => (
                          <label className="recipient-option" key={contact.id}>
                            <input type="checkbox" checked={selectedIds.includes(contact.id)} onChange={() => toggleContact(contact.id)} />
                            <span>{contact.name}<small>{contact.phone}</small></span>
                          </label>
                        ))}
                      </div> : <p className="muted small-copy">No matching contacts.</p>}
                    </>
                  ) : <p className="muted small-copy">Add contacts before creating a campaign with recipients.</p>}
                </div>
              </>
            )}
            <div className="campaign-form-actions">
              <button className="button button-primary" type="submit" value="send" disabled={busy}>
                {busy && campaignAction === 'send' ? 'Creating and sending…' : 'Send campaign'}
              </button>
              <button className="button button-secondary" type="submit" value="draft" disabled={busy}>
                {busy && campaignAction === 'draft' ? 'Saving…' : editingCampaignId ? 'Save changes' : 'Create draft'}
              </button>
            </div>
          </form>
          {importResult && (
            <div className="import-summary">
              <strong>{importResult.wasUpdate ? 'Draft updated' : 'Draft created'} · {importResult.totalRecipients} recipient(s)</strong>
              {(importResult.duplicatesSkipped > 0 || importResult.invalidSkipped > 0) && (
                <span>{importResult.duplicatesSkipped} duplicate(s) skipped · {importResult.invalidSkipped} invalid number(s) skipped</span>
              )}
              {importResult.importErrors?.length > 0 && (
                <details><summary>View skipped rows</summary>
                  <ul>{importResult.importErrors.map((item, index) => <li key={`${item.phone}-${index}`}>{item.name || item.phone || 'Row'}: {item.reason}</li>)}</ul>
                </details>
              )}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-heading"><div><h3>Your campaigns</h3><p className="muted">Drafts and delivery results.</p></div><span className="count-pill">{campaigns.length}</span></div>
          <p className="inline-message campaign-send-notice">Sending uses the configured account and deducts wallet funds. Leave campaigns as drafts until when ready, its delivery-report are configured and you are ready to send.</p>
          {campaigns.length ? (
            <div className="campaign-list">
              {campaigns.map((campaign) => (
                <article className="campaign-card" key={campaign.id}>
                  <div className="campaign-card-top"><div><h4>{campaign.name}</h4><StatusBadge status={campaign.status} /></div><button className="text-button" onClick={() => showMessages(campaign)}>Messages</button></div>
                  <p className="campaign-message">Sender ID: {campaign.sender_id || 'DarElmer'} · {campaign.message}</p>
                  <div className="campaign-metrics"><span><strong>{campaign.total_recipients || 0}</strong> recipients</span><span><strong>{campaign.total_sent || 0}</strong> delivered</span><span><strong>{campaign.total_failed || 0}</strong> failed</span></div>
                  {campaign.status === 'draft' && (
                    <div className="campaign-draft-actions">
                      <button className="button button-secondary button-small" disabled={busy} onClick={() => editDraft(campaign)}>
                        Edit draft
                      </button>
                      <button className="button button-secondary button-small" disabled={busy || contacts.length === 0} onClick={() => openRecipientPicker(campaign)}>
                        Add recipients
                      </button>
                      <button className="button button-primary button-small" disabled={busy || !Number(campaign.total_recipients)} onClick={() => sendCampaign(campaign)} title={!Number(campaign.total_recipients) ? 'Add at least one recipient before sending' : undefined}>
                        Send campaign
                      </button>
                    </div>
                  )}
                  {campaign.status === 'draft' && !Number(campaign.total_recipients) && (
                    <p className="muted small-copy">Add at least one recipient to enable Send campaign.</p>
                  )}
                </article>
              ))}
            </div>
          ) : <EmptyState title="No campaigns yet" detail="Create a draft and add recipients to begin." icon="🪪" />}
        </section>
      </div>

      {details && (
        <div className="modal-backdrop" role="presentation" onClick={(event) => event.target === event.currentTarget && setDetails(null)}>
          <section className="modal panel" role="dialog" aria-modal="true" aria-labelledby="message-dialog-title">
            <div className="panel-heading"><div><h3 id="message-dialog-title">{details.campaign.name} messages</h3><p className="muted">{details.count} message record(s)</p></div><button className="icon-button" onClick={() => setDetails(null)} aria-label="Close">×</button></div>
            {details.messages.length ? <div className="table-wrap"><table><thead><tr><th>Recipient</th><th>Phone</th><th>Status</th><th>Termii report</th><th>Termii reference</th></tr></thead><tbody>{details.messages.map((message) => <tr key={message.id}><td>{message.contact_name || 'Contact removed'}</td><td>{message.phone}</td><td><StatusBadge status={message.status} />{message.error_message && <small className="table-error">{message.error_message}</small>}</td><td>{message.delivery_status || 'Awaiting report'}</td><td>{message.provider_message_id || '—'}</td></tr>)}</tbody></table></div> : <EmptyState title="No messages" detail="Add recipients to this campaign first." />}
          </section>
        </div>
      )}

      {recipientCampaign && (
        <div className="modal-backdrop" role="presentation" onClick={(event) => event.target === event.currentTarget && setRecipientCampaign(null)}>
          <section className="modal panel" role="dialog" aria-modal="true" aria-labelledby="recipient-dialog-title">
            <div className="panel-heading">
              <div>
                <h3 id="recipient-dialog-title">Add recipients</h3>
                <p className="muted">Choose contacts for “{recipientCampaign.name}”.</p>
              </div>
              <button className="icon-button" onClick={() => setRecipientCampaign(null)} aria-label="Close">×</button>
            </div>
            <div className="recipient-picker">
              <div className="recipient-heading"><strong>Contacts</strong><span>{recipientSelection.length} selected</span></div>
              <input className="contact-search-input" type="search" aria-label="Search saved contacts by name or phone number" value={recipientContactSearch} onChange={(event) => setRecipientContactSearch(event.target.value)} placeholder="Search by name or phone number" />
              {visibleRecipientContacts.length ? <div className="recipient-options">
                {visibleRecipientContacts.map((contact) => (
                  <label className="recipient-option" key={contact.id}>
                    <input type="checkbox" checked={recipientSelection.includes(contact.id)} onChange={() => toggleRecipient(contact.id)} />
                    <span>{contact.name}<small>{contact.phone}</small></span>
                  </label>
                ))}
              </div> : <p className="muted small-copy">No matching contacts.</p>}
            </div>
            <div className="recipient-modal-actions">
              <button className="button button-secondary" type="button" onClick={() => setRecipientCampaign(null)} disabled={busy}>Cancel</button>
              <button className="button button-primary" type="button" onClick={addRecipientsToDraft} disabled={busy || recipientSelection.length === 0}>
                {busy ? 'Adding…' : `Add ${recipientSelection.length || ''} recipient${recipientSelection.length === 1 ? '' : 's'}`}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
