import { useCallback, useEffect, useState } from 'react'
import api from './api'
import './AdminApp.css'

const adminNavigation = [
  { id: 'overview', label: 'Dashboard', icon: '⌂' },
  { id: 'users', label: 'Users', icon: '◉' },
  { id: 'transactions', label: 'Transactions', icon: '₦' },
  { id: 'campaigns', label: 'Campaigns', icon: '▤' },
  { id: 'complaints', label: 'Complaints', icon: '✉' },
  { id: 'audit', label: 'Audit log', icon: '↻' },
]

const money = (amount) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0)

const dateTime = (value) => value ? new Date(value).toLocaleString() : '—'
const walletTransactionLabel = (transaction) => {
  if (transaction.type === 'recharge') return 'Wallet top-up'
  if (transaction.type === 'sms_reserve') return `Campaign SMS reserve${transaction.campaign_name ? ` · ${transaction.campaign_name}` : ''}`
  if (transaction.type === 'sms_charge') return `Campaign SMS charge${transaction.campaign_name ? ` · ${transaction.campaign_name}` : ''}`
  if (transaction.type === 'sms_refund') return `Campaign SMS refund${transaction.campaign_name ? ` · ${transaction.campaign_name}` : ''}`
  return transaction.type
}
const requestError = (error) =>
  error.response?.data?.message || error.message || 'Something went wrong'

function AdminLogin({ onAuthenticated }) {
  const [form, setForm] = useState({ email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')

    try {
      const { data } = await api.post('/admin/login', form)
      localStorage.setItem('sms_admin_token', data.token)
      localStorage.setItem('sms_admin_user', JSON.stringify(data.user))
      onAuthenticated(data)
    } catch (loginError) {
      setError(requestError(loginError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <div className="admin-lock-icon" aria-hidden="true">◆</div>
        <p className="admin-eyebrow">DAR ELMER’S DIGITAL SERVICES</p>
        <h1>Administrator sign in</h1>
        <p className="admin-muted">This area is restricted to authorized administrators.</p>
        <form className="admin-form" onSubmit={submit}>
          <label>Email address<input type="email" autoComplete="username" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label>
          <label>Password<input type="password" autoComplete="current-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required /></label>
          {error && <p className="admin-error">{error}</p>}
          <button className="admin-button admin-button-primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in to admin'}</button>
        </form>
        <a className="admin-back-link" href="/">← Back to website</a>
      </section>
    </main>
  )
}

function AdminStat({ label, value, note }) {
  return (
    <article className="admin-stat">
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </article>
  )
}

function AdminStatus({ status, removed }) {
  const label = String(status || 'Unknown').replace(/_/g, ' ')
  return (
    <span className={`admin-status ${removed ? 'is-removed' : ''}`}>
      {removed ? 'Removed' : label}
    </span>
  )
}

function Pager({ page, pages, onChange }) {
  if (pages <= 1) return null
  return (
    <div className="admin-pager">
      <button disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </div>
  )
}

function UserDetails({ data }) {
  const user = data.user
  return (
    <div className="admin-detail-content">
      <div className="admin-user-summary">
        <div className="admin-user-avatar">{(user.name || 'U').charAt(0).toUpperCase()}</div>
        <div>
          <h3>{user.name}</h3>
          <p>{user.email} · {user.phone}</p>
          <small>Joined {dateTime(user.created_at)} · Wallet {money(user.wallet_balance)}</small>
        </div>
      </div>
      <div className="admin-detail-grid">
        <section><h4>Contacts ({data.contacts.length})</h4>
          {data.contacts.length ? <ul className="admin-record-list">{data.contacts.slice(0, 100).map((contact) => <li key={contact.id}><strong>{contact.name}</strong><span>{contact.phone}</span></li>)}</ul> : <p className="admin-muted">No contacts.</p>}
        </section>
        <section><h4>Campaigns ({data.campaigns.length})</h4>
          {data.campaigns.length ? <ul className="admin-record-list">{data.campaigns.slice(0, 100).map((campaign) => <li key={campaign.id}><strong>{campaign.name}</strong><span>{campaign.removed_at ? 'Removed' : campaign.status} · {campaign.total_recipients} recipients</span></li>)}</ul> : <p className="admin-muted">No campaigns.</p>}
        </section>
        <section><h4>Wallet transactions</h4>
          {data.walletTransactions.length ? <ul className="admin-record-list">{data.walletTransactions.slice(0, 50).map((transaction) => {
            const credit = ['recharge', 'sms_refund'].includes(transaction.type)
            return <li key={transaction.id}><strong>{walletTransactionLabel(transaction)} · {credit ? '+' : '−'}{money(transaction.amount)}</strong><span>{transaction.reference} · {dateTime(transaction.created_at)}</span></li>
          })}</ul> : <p className="admin-muted">No wallet transactions.</p>}
        </section>
        <section><h4>Pending or failed top-ups</h4>
          {data.paymentTransactions.length ? <ul className="admin-record-list">{data.paymentTransactions.slice(0, 50).map((transaction) => <li key={transaction.id}><strong>{money(transaction.amount)} · {transaction.status}</strong><span>{transaction.tx_ref} · {dateTime(transaction.created_at)}</span></li>)}</ul> : <p className="admin-muted">No payment transactions.</p>}
        </section>
      </div>
      <p className="admin-privacy-note">Password credentials and password hashes are never shown in this view.</p>
    </div>
  )
}

function CampaignDetails({ data, onRemove, onRestore }) {
  const { campaign, messages } = data
  return (
    <div className="admin-detail-content">
      <div className="admin-detail-campaign-heading">
        <div>
          <AdminStatus status={campaign.status} removed={Boolean(campaign.removed_at)} />
          <h3>{campaign.name}</h3>
          <p>Owner: {campaign.user_name} · {campaign.user_email}</p>
        </div>
        {campaign.removed_at
          ? <button className="admin-button admin-button-secondary" onClick={() => onRestore(campaign)}>Restore</button>
          : <button className="admin-button admin-button-danger" onClick={() => onRemove(campaign)}>Remove campaign</button>}
      </div>
      <div className="admin-message-box"><span>CAMPAIGN MESSAGE</span><p>{campaign.message}</p></div>
      {campaign.removed_at && <p className="admin-removal-reason"><strong>Removal reason:</strong> {campaign.removal_reason || 'No reason recorded'}</p>}
      <div className="admin-campaign-numbers">
        <span><strong>{campaign.total_recipients}</strong> recipients</span>
        <span><strong>{campaign.total_sent}</strong> delivered</span>
        <span><strong>{campaign.total_failed}</strong> failed</span>
        <span>Created {dateTime(campaign.created_at)}</span>
      </div>
      <h4>Recipient and delivery records ({messages.length})</h4>
      {messages.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Recipient</th><th>Phone</th><th>Status</th><th>Termii report</th><th>Termii reference</th><th>Submitted</th></tr></thead>
            <tbody>{messages.map((message) => <tr key={message.id}><td>{message.contact_name || 'Contact removed'}</td><td>{message.phone}</td><td><AdminStatus status={message.status} /></td><td>{message.delivery_status || 'Awaiting report'}</td><td>{message.provider_message_id || '—'}</td><td>{dateTime(message.sent_at)}</td></tr>)}</tbody>
          </table>
        </div>
      ) : <p className="admin-muted">No message records.</p>}
    </div>
  )
}

function AdminApp() {
  const [token, setToken] = useState(() => localStorage.getItem('sms_admin_token') || '')
  const [admin, setAdmin] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sms_admin_user') || 'null')
    } catch {
      return null
    }
  })
  const [page, setPage] = useState('overview')
  const [pageNumber, setPageNumber] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [transactionView, setTransactionView] = useState('users')
  const [selectedTransactionUser, setSelectedTransactionUser] = useState(null)
  const [data, setData] = useState(null)
  const [details, setDetails] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('sms_admin_token')))
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  const loadPage = useCallback(async () => {
    if (!token) return null
    if (page === 'overview') {
      const response = await api.get('/admin/overview')
      return response.data
    }
    if (page === 'users') {
      const response = await api.get('/admin/users', { params: { page: pageNumber, search } })
      return response.data
    }
    if (page === 'transactions') {
      if (transactionView === 'users') {
        const response = await api.get('/admin/users', { params: { page: pageNumber, search } })
        return { ...response.data, view: 'users' }
      }

      const params = {
        page: pageNumber,
        search,
        ...(transactionView === 'user' && selectedTransactionUser
          ? { userId: selectedTransactionUser.id }
          : {}),
      }
      const response = await api.get('/admin/transactions', { params })
      return {
        ...response.data,
        view: transactionView,
        selectedUser: selectedTransactionUser,
      }
    }
    if (page === 'campaigns') {
      const response = await api.get('/admin/campaigns', { params: { page: pageNumber, search } })
      return response.data
    }
    if (page === 'complaints') {
      const response = await api.get('/admin/complaints', { params: { page: pageNumber } })
      return response.data
    }
    const response = await api.get('/admin/audit-logs', { params: { page: pageNumber } })
    return response.data
  }, [page, pageNumber, search, selectedTransactionUser, token, transactionView])

  const logout = useCallback((message = '') => {
    localStorage.removeItem('sms_admin_token')
    localStorage.removeItem('sms_admin_user')
    setToken('')
    setAdmin(null)
    setData(null)
    setDetails(null)
    if (message) setError(message)
  }, [])

  const handleLoadError = useCallback((loadError) => {
    if (loadError.response?.status === 401 || loadError.response?.status === 403) {
      logout('Admin access is no longer valid. Please sign in again.')
    } else {
      setError(requestError(loadError))
    }
  }, [logout])

  useEffect(() => {
    if (!token) return undefined

    let active = true
    loadPage()
      .then((pageData) => {
        if (active && pageData) {
          setData(pageData)
          setError('')
        }
      })
      .catch((loadError) => {
        if (active) handleLoadError(loadError)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [handleLoadError, loadPage, token])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(''), 4500)
    return () => window.clearTimeout(timer)
  }, [toast])

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await loadPage())
    } catch (loadError) {
      handleLoadError(loadError)
    } finally {
      setLoading(false)
    }
  }, [handleLoadError, loadPage])

  const authenticate = (result) => {
    setToken(result.token)
    setAdmin(result.user)
    setData(null)
    setLoading(true)
    setError('')
  }

  const navigate = (nextPage) => {
    setPage(nextPage)
    setPageNumber(1)
    setSearchInput('')
    setSearch('')
    setTransactionView('users')
    setSelectedTransactionUser(null)
    setData(null)
    setLoading(true)
    setError('')
    setDetails(null)
  }

  const selectTransactionUser = (user) => {
    setSelectedTransactionUser(user)
    setTransactionView('user')
    setPageNumber(1)
    setSearchInput('')
    setSearch('')
    setData(null)
    setLoading(true)
    setError('')
  }

  const showAllTransactions = () => {
    setSelectedTransactionUser(null)
    setTransactionView('all')
    setPageNumber(1)
    setSearchInput('')
    setSearch('')
    setData(null)
    setLoading(true)
    setError('')
  }

  const showTransactionUsers = () => {
    setSelectedTransactionUser(null)
    setTransactionView('users')
    setPageNumber(1)
    setSearchInput('')
    setSearch('')
    setData(null)
    setLoading(true)
    setError('')
  }

  const viewUser = async (id) => {
    setError('')
    try {
      const { data: userData } = await api.get(`/admin/users/${id}`)
      setDetails({ type: 'user', data: userData })
    } catch (detailError) {
      handleLoadError(detailError)
    }
  }

  const viewCampaign = async (id) => {
    setError('')
    try {
      const { data: campaignData } = await api.get(`/admin/campaigns/${id}`)
      setDetails({ type: 'campaign', data: campaignData })
    } catch (detailError) {
      handleLoadError(detailError)
    }
  }

  const removeCampaign = async (campaign) => {
    if (!window.confirm(`Hide "${campaign.name}" from the user's workspace? The campaign and billing records will be retained.`)) return
    const reason = window.prompt('Enter a moderation reason (at least 5 characters):')
    if (reason === null) return

    setError('')
    try {
      await api.delete(`/admin/campaigns/${campaign.id}`, { data: { reason } })
      setToast('Campaign soft-removed. Its records remain available in the admin area.')
      setDetails(null)
      await refresh()
    } catch (actionError) {
      handleLoadError(actionError)
    }
  }

  const restoreCampaign = async (campaign) => {
    if (!window.confirm(`Restore "${campaign.name}" to the user's workspace?`)) return
    setError('')
    try {
      await api.post(`/admin/campaigns/${campaign.id}/restore`)
      setToast('Campaign restored.')
      setDetails(null)
      await refresh()
    } catch (actionError) {
      handleLoadError(actionError)
    }
  }

  if (!token) return <AdminLogin onAuthenticated={authenticate} />

  const activePage = adminNavigation.find((item) => item.id === page)

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <a className="admin-brand" href="/"><span className="admin-brand-icon">D</span><span>Dar Elmer’s<small>ADMIN CONSOLE</small></span></a>
        <p className="admin-nav-label">ADMIN TOOLS</p>
        <nav className="admin-nav" aria-label="Admin navigation">
          {adminNavigation.map((item) => <button key={item.id} className={page === item.id ? 'active' : ''} onClick={() => navigate(item.id)}><span>{item.icon}</span>{item.label}</button>)}
        </nav>
        <div className="admin-sidebar-bottom">
          <span className="admin-secure-label">● Secure admin session</span>
          <button onClick={() => logout()}>Sign out</button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div><span>Admin</span><b>/</b><strong>{activePage?.label}</strong></div>
          <span className="admin-user-chip">{admin?.name || admin?.email}</span>
        </header>
        <section className="admin-page-content">
          {error && <div className="admin-error admin-page-error">{error}<button onClick={refresh}>Retry</button></div>}
          {toast && <div className="admin-toast" role="status">{toast}</div>}
          {loading && !data ? <div className="admin-loading">Loading admin data…</div> : (
            <>
              {page === 'overview' && <AdminOverview data={data} />}
              {page === 'users' && <AdminUsers data={data} searchInput={searchInput} setSearchInput={setSearchInput} onSearch={() => { setPageNumber(1); setSearch(searchInput.trim()) }} onPage={setPageNumber} onView={viewUser} />}
              {page === 'transactions' && <AdminTransactions
                data={data}
                searchInput={searchInput}
                setSearchInput={setSearchInput}
                onSearch={() => { setPageNumber(1); setSearch(searchInput.trim()) }}
                onPage={setPageNumber}
                onSelectUser={selectTransactionUser}
                onShowAll={showAllTransactions}
                onShowUsers={showTransactionUsers}
              />}
              {page === 'campaigns' && <AdminCampaigns data={data} searchInput={searchInput} setSearchInput={setSearchInput} onSearch={() => { setPageNumber(1); setSearch(searchInput.trim()) }} onPage={setPageNumber} onView={viewCampaign} onRemove={removeCampaign} onRestore={restoreCampaign} />}
              {page === 'complaints' && <AdminComplaints data={data} onPage={setPageNumber} />}
              {page === 'audit' && <AdminAudit data={data} onPage={setPageNumber} />}
            </>
          )}
        </section>
      </main>

      {details && (
        <div className="admin-modal-backdrop" onClick={(event) => event.target === event.currentTarget && setDetails(null)}>
          <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-detail-title">
            <header><h2 id="admin-detail-title">{details.type === 'user' ? 'User record' : 'Campaign record'}</h2><button onClick={() => setDetails(null)} aria-label="Close dialog">×</button></header>
            {details.type === 'user'
              ? <UserDetails data={details.data} />
              : <CampaignDetails data={details.data} onRemove={removeCampaign} onRestore={restoreCampaign} />}
          </section>
        </div>
      )}
    </div>
  )
}

function AdminOverview({ data }) {
  if (!data) return null
  const stats = [
    { label: 'User accounts', value: data.users },
    { label: 'Contacts', value: data.contacts },
    { label: 'Active campaigns', value: data.campaigns.active, note: `${data.campaigns.removed} removed` },
    { label: 'Messages delivered', value: data.messages.sent },
    { label: 'Failed messages', value: data.messages.failed },
    { label: 'User wallet funds', value: money(data.walletBalance) },
  ]

  return (
    <>
      <AdminPageHeading eyebrow="SYSTEM SUMMARY" title="Admin overview" detail="Monitor account, campaign, messaging, and wallet totals." />
      <div className="admin-stats-grid">{stats.map((stat) => <AdminStat key={stat.label} {...stat} />)}</div>
      <section className="admin-panel admin-overview-panel">
        <div><h2>Administration tools</h2><p>Use the sidebar to review users, transactions, campaigns, and audit logs. Select a user by name to open one account record at a time.</p></div>
      </section>
    </>
  )
}

function AdminPageHeading({ eyebrow, title, detail }) {
  return <div className="admin-page-heading"><p className="admin-eyebrow">{eyebrow}</p><h1>{title}</h1><p className="admin-muted">{detail}</p></div>
}

function AdminSearch({ value, onChange, onSubmit, placeholder }) {
  return <form className="admin-search" onSubmit={(event) => { event.preventDefault(); onSubmit() }}><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /><button>Search</button></form>
}

function AdminUsers({ data, searchInput, setSearchInput, onSearch, onPage, onView }) {
  if (!data) return null
  return (
    <>
      <div className="admin-list-heading"><AdminPageHeading eyebrow="ACCOUNT OVERSIGHT" title="Users" detail={`${data.total} customer account(s). Browse the paginated list or search by name, email, or phone.`} /><AdminSearch value={searchInput} onChange={setSearchInput} onSubmit={onSearch} placeholder="Search name, email, or phone" /></div>
      <section className="admin-panel">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>User</th><th>Email</th><th>Phone</th><th>Contacts</th><th>Campaigns</th><th>Wallet</th><th>Joined</th><th></th></tr></thead>
            <tbody>{data.users.map((user) => (
              <tr key={user.id}>
                <td><strong>{user.name}</strong></td>
                <td>{user.email}</td>
                <td>{user.phone}</td>
                <td>{user.contacts_count}</td>
                <td>{user.campaigns_count}</td>
                <td>{money(user.wallet_balance)}</td>
                <td>{dateTime(user.created_at)}</td>
                <td><button className="admin-table-action" onClick={() => onView(user.id)}>View details</button></td>
              </tr>
            ))}</tbody>
          </table>
          {!data.users.length && <p className="admin-empty">No users match this search.</p>}
        </div>
        <Pager page={data.page} pages={data.pages} onChange={onPage} />
      </section>
    </>
  )
}

function AdminTransactions({
  data,
  searchInput,
  setSearchInput,
  onSearch,
  onPage,
  onSelectUser,
  onShowAll,
  onShowUsers,
}) {
  if (!data) return null

  if (data.view === 'users') {
    return (
      <>
        <div className="admin-list-heading">
          <AdminPageHeading eyebrow="FINANCIAL OVERSIGHT" title="Transactions" detail="Choose a user to review their wallet activity, or open the combined transaction list." />
          <div className="admin-transaction-controls">
            <AdminSearch value={searchInput} onChange={setSearchInput} onSubmit={onSearch} placeholder="Find user by name, email, or phone" />
            <button className="admin-button admin-button-primary" onClick={onShowAll}>View all transactions</button>
          </div>
        </div>
        <section className="admin-panel">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>User</th><th>Email</th><th>Phone</th><th>Current wallet</th><th></th></tr></thead>
              <tbody>{data.users.map((user) => (
                <tr key={user.id}>
                  <td><strong>{user.name}</strong></td>
                  <td>{user.email}</td>
                  <td>{user.phone}</td>
                  <td>{money(user.wallet_balance)}</td>
                  <td><button className="admin-table-action" onClick={() => onSelectUser(user)}>View transactions</button></td>
                </tr>
              ))}</tbody>
            </table>
            {!data.users.length && <p className="admin-empty">No users match this search.</p>}
          </div>
          <Pager page={data.page} pages={data.pages} onChange={onPage} />
        </section>
      </>
    )
  }

  const isSelectedUserView = data.view === 'user'
  return (
    <>
      <div className="admin-list-heading">
        <AdminPageHeading
          eyebrow="FINANCIAL OVERSIGHT"
          title={isSelectedUserView ? `${data.selectedUser?.name || 'User'} transactions` : 'All transactions'}
          detail={isSelectedUserView
            ? `${data.selectedUser?.email || ''} · Current wallet ${money(data.selectedUser?.wallet_balance)}`
            : `${data.total} wallet transaction(s) and incomplete top-up attempt(s) across all users.`}
        />
        <div className="admin-transaction-controls">
          <AdminSearch value={searchInput} onChange={setSearchInput} onSubmit={onSearch} placeholder={isSelectedUserView ? 'Search this user’s transactions' : 'Search user, email, campaign, or reference'} />
          <div className="admin-transaction-actions">
            {isSelectedUserView && <button className="admin-button admin-button-secondary" onClick={onShowUsers}>Choose another user</button>}
            {!isSelectedUserView && <button className="admin-button admin-button-secondary" onClick={onShowUsers}>Select a user</button>}
            {isSelectedUserView && <button className="admin-button admin-button-primary" onClick={onShowAll}>View all transactions</button>}
          </div>
        </div>
      </div>
      <section className="admin-panel">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Date</th><th>User</th><th>Activity</th><th>Reference</th><th>Amount</th><th>Current wallet</th></tr></thead>
            <tbody>{data.transactions.map((transaction) => {
              const isWalletTransaction = transaction.transaction_source === 'wallet'
              const credit = ['recharge', 'sms_refund'].includes(transaction.type)
              const activity = isWalletTransaction
                ? walletTransactionLabel(transaction)
                : `Flutterwave top-up (${transaction.status})`
              const amount = isWalletTransaction
                ? `${credit ? '+' : '−'}${money(transaction.amount)}`
                : money(transaction.amount)
              return (
                <tr key={`${transaction.transaction_source}-${transaction.id}`}>
                  <td>{dateTime(transaction.created_at)}</td>
                  <td><strong>{transaction.user_name}</strong><small>{transaction.user_email}</small></td>
                  <td>{activity}</td>
                  <td>{transaction.reference}</td>
                  <td>{amount}{!isWalletTransaction && <small>Not credited</small>}</td>
                  <td>{money(transaction.wallet_balance)}</td>
                </tr>
              )
            })}</tbody>
          </table>
          {!data.transactions.length && <p className="admin-empty">No transactions match this search.</p>}
        </div>
        <Pager page={data.page} pages={data.pages} onChange={onPage} />
      </section>
    </>
  )
}

function AdminCampaigns({ data, searchInput, setSearchInput, onSearch, onPage, onView, onRemove, onRestore }) {
  if (!data) return null
  return (
    <>
      <div className="admin-list-heading"><AdminPageHeading eyebrow="CONTENT MODERATION" title="Campaigns" detail={`${data.total} campaign record(s), including soft-removed campaigns.`} /><AdminSearch value={searchInput} onChange={setSearchInput} onSubmit={onSearch} placeholder="Search campaign or owner" /></div>
      <section className="admin-panel">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Campaign</th><th>Owner</th><th>Status</th><th>Recipients</th><th>Created</th><th>Moderation</th><th></th></tr></thead>
            <tbody>{data.campaigns.map((campaign) => <tr key={campaign.id}><td><strong>{campaign.name}</strong><small className="admin-message-preview">{campaign.message}</small></td><td>{campaign.user_name}<small>{campaign.user_email}</small></td><td><AdminStatus status={campaign.status} removed={Boolean(campaign.removed_at)} /></td><td>{campaign.total_recipients}</td><td>{dateTime(campaign.created_at)}</td><td>{campaign.removed_at ? dateTime(campaign.removed_at) : '—'}</td><td className="admin-row-actions"><button className="admin-table-action" onClick={() => onView(campaign.id)}>Review</button>{campaign.removed_at ? <button className="admin-table-action" onClick={() => onRestore(campaign)}>Restore</button> : <button className="admin-table-action danger" onClick={() => onRemove(campaign)}>Remove</button>}</td></tr>)}</tbody>
          </table>
          {!data.campaigns.length && <p className="admin-empty">No campaigns match this search.</p>}
        </div>
        <Pager page={data.page} pages={data.pages} onChange={onPage} />
      </section>
    </>
  )
}

function AdminAudit({ data, onPage }) {
  if (!data) return null
  return (
    <>
      <AdminPageHeading eyebrow="ACCOUNTABILITY" title="Audit log" detail="Admin actions taken on campaigns are retained here." />
      <section className="admin-panel">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Action</th><th>Campaign ID</th><th>Administrator</th><th>Details</th><th>Date</th></tr></thead>
            <tbody>{data.logs.map((log) => <tr key={log.id}><td>{log.action.replaceAll('_', ' ')}</td><td>{log.target_id}</td><td>{log.admin_name}<small>{log.admin_email}</small></td><td className="admin-audit-details">{log.details}</td><td>{dateTime(log.created_at)}</td></tr>)}</tbody>
          </table>
          {!data.logs.length && <p className="admin-empty">No moderation actions recorded yet.</p>}
        </div>
        <Pager page={data.page} pages={data.pages} onChange={onPage} />
      </section>
    </>
  )
}

function AdminComplaints({ data, onPage }) {
  if (!data) return null
  return (
    <>
      <AdminPageHeading eyebrow="CUSTOMER SUPPORT" title="Complaints inbox" detail={`${data.total} complaint(s) submitted through the website contact form.`} />
      <section className="admin-panel">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>From</th><th>Email</th><th>Complaint</th><th>Received</th></tr></thead>
            <tbody>{data.complaints.map((complaint) => (
              <tr key={complaint.id}>
                <td><strong>{complaint.name}</strong><small>Reference #{complaint.id}</small></td>
                <td><a className="admin-email-link" href={`mailto:${encodeURIComponent(complaint.email)}`}>{complaint.email}</a></td>
                <td className="admin-complaint-message">{complaint.message}</td>
                <td>{dateTime(complaint.created_at)}</td>
              </tr>
            ))}</tbody>
          </table>
          {!data.complaints.length && <p className="admin-empty">No complaints have been submitted.</p>}
        </div>
        <Pager page={data.page} pages={data.pages} onChange={onPage} />
      </section>
    </>
  )
}

export default AdminApp
