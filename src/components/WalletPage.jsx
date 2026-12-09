import { useEffect, useState } from 'react'
import api from '../api'
import { currency, dateTime, getErrorMessage, transactionAmount, transactionLabel } from './utils'
import EmptyState from './EmptyState'
import PageIntro from './PageIntro'

export default function WalletPage({ data, onRefresh, notify, historyOnly = false }) {
  const balance = data?.balance
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [history, setHistory] = useState(null)
  const [historyPage, setHistoryPage] = useState(1)
  const [historyReload, setHistoryReload] = useState(0)
  const [historyLoading, setHistoryLoading] = useState(true)
  const [historyError, setHistoryError] = useState('')

  useEffect(() => {
    let active = true
    api.get('/wallet/transactions', { params: { page: historyPage } })
      .then(({ data: result }) => {
        if (active) {
          setHistory(result)
          setHistoryError('')
        }
      })
      .catch((requestError) => {
        if (active) setHistoryError(getErrorMessage(requestError))
      })
      .finally(() => {
        if (active) setHistoryLoading(false)
      })

    return () => {
      active = false
    }
  }, [data, historyPage, historyReload])

  useEffect(() => {
    if (historyOnly) return undefined

    const params = new URLSearchParams(window.location.search)
    if (!params.has('payment_status')) return

    const txRef = params.get('tx_ref')
    if (!txRef) {
      notify('We could not identify the returned payment. Check your wallet balance before trying again.')
      params.delete('payment_status')
      const search = params.toString()
      const nextUrl = `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`
      window.history.replaceState(null, '', nextUrl)
      return
    }

    api.get(`/wallet/payment/status/${encodeURIComponent(txRef)}`)
      .then(async ({ data: result }) => {
        if (result.status === 'successful') {
          notify('Payment verified. Your wallet has been funded.')
          await onRefresh()
        } else if (result.status === 'failed') {
          notify('Payment was not completed. Your wallet was not charged.')
        } else {
          notify('Payment is still being confirmed. Your wallet will update after verification.')
        }
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => {
        params.delete('payment_status')
        params.delete('tx_ref')
        const search = params.toString()
        const nextUrl = `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`
        window.history.replaceState(null, '', nextUrl)
      })
  }, [historyOnly, notify, onRefresh])

  const startRecharge = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { data: result } = await api.post('/wallet/recharge', { amount: Number(amount) })
      if (!result.paymentUrl) throw new Error('Flutterwave did not provide a checkout link.')
      window.location.assign(result.paymentUrl)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {historyOnly
        ? <PageIntro eyebrow="ACCOUNT ACTIVITY" title="Transaction History" detail="Review wallet top-ups, campaign charges, refunds, and payment attempts." />
        : <PageIntro eyebrow="ACCOUNT FUNDS" title="Wallet" detail="Top up your balance to pay for SMS campaigns." />}
      {!historyOnly && error && <p className="inline-message error-message">{error}</p>}
      {!historyOnly && (
        <div className="wallet-grid">
          <section className="balance-card">
            <div className="balance-card-top"><span className="wallet-teaser-icon">₦</span><span className="balance-label">AVAILABLE BALANCE</span></div>
            <strong>{balance === undefined ? '—' : currency(balance)}</strong>
            <p>Campaign charges are calculated at ₦8 per SMS unit.</p>
          </section>
          <section className="panel recharge-panel">
            <div className="panel-heading"><div><h3>Add funds</h3><p className="muted">Minimum top-up is ₦100.</p></div></div>
            <form className="form-stack" onSubmit={startRecharge}>
              <label>Amount (NGN)<div className="amount-input"><span>₦</span><input type="number" min="100" step="1" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="1000" required /></div></label>
              <button className="button button-primary button-wide" disabled={busy}>{busy ? 'Redirecting to Flutterwave…' : 'Continue to payment'}</button>
            </form>
            <p className="muted small-copy">You’ll be redirected to Flutterwave’s secure checkout. Your balance updates only after payment is verified.</p>
          </section>
        </div>
      )}
      <section className="panel transaction-history-panel">
        <div className="panel-heading">
          {!historyOnly && (
            <div><h3>Transaction history</h3><p className="muted">Wallet top-ups, campaign charges, refunds, and incomplete payment attempts.</p></div>
          )}
          <span className="count-pill">{history?.total || 0}</span>
        </div>
        {historyError && <p className="inline-message error-message">{historyError} <button className="text-button" onClick={() => { setHistory(null); setHistoryError(''); setHistoryLoading(true); setHistoryReload((reload) => reload + 1) }}>Retry</button></p>}
        {historyLoading ? <p className="muted">Loading transactions…</p> : historyError ? null : history?.transactions?.length ? (
          <>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Date</th><th>Activity</th><th>Reference</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>
                  {history.transactions.map((transaction) => {
                    return (
                      <tr key={`${transaction.transaction_source}-${transaction.id}`}>
                        <td>{dateTime(transaction.created_at)}</td>
                        <td className="primary-cell">{transactionLabel(transaction)}</td>
                        <td>{transaction.reference}</td>
                        <td>{transactionAmount(transaction)}</td>
                        <td>{transaction.status}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {history.pages > 1 && (
              <div className="transaction-pager">
                <button className="button button-secondary button-small" disabled={historyPage <= 1} onClick={() => { setHistory(null); setHistoryError(''); setHistoryLoading(true); setHistoryPage((page) => page - 1) }}>Previous</button>
                <span>Page {historyPage} of {history.pages}</span>
                <button className="button button-secondary button-small" disabled={historyPage >= history.pages} onClick={() => { setHistory(null); setHistoryError(''); setHistoryLoading(true); setHistoryPage((page) => page + 1) }}>Next</button>
              </div>
            )}
          </>
        ) : <EmptyState title="No transactions yet" detail="Wallet top-ups and campaign charges will appear here." />}
        <p className="muted small-copy">Your available balance is shown above. Contact management is currently free and does not create wallet charges.</p>
      </section>
    </>
  )
}
