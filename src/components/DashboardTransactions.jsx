import { dateTime, transactionAmount, transactionLabel } from './utils'
import EmptyState from './EmptyState'

function DashboardTransactionRow({ transaction }) {
  return (
    <tr>
      <td>{dateTime(transaction.created_at)}</td>
      <td className="primary-cell">{transactionLabel(transaction)}</td>
      <td>{transaction.reference}</td>
      <td>{transactionAmount(transaction)}</td>
      <td>{transaction.status}</td>
    </tr>
  )
}

function DashboardTransactionTable({ transactions }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Activity</th>
            <th>Reference</th>
            <th>Amount</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => (
            <DashboardTransactionRow
              key={`${transaction.transaction_source}-${transaction.id}`}
              transaction={transaction}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function DashboardTransactions({ transactions, onViewAll }) {
  return (
    <section className="panel recent-transactions-panel">
      <div className="panel-heading">
        <div>
          <h3>Recent transactions</h3>
          <p className="muted">Wallet top-ups, campaign charges, refunds, and payment attempts.</p>
        </div>
        <button className="text-button" onClick={onViewAll}>View all</button>
      </div>
      {transactions.length ? (
        <DashboardTransactionTable transactions={transactions.slice(0, 5)} />
      ) : (
        <EmptyState title="No transactions yet" detail="Wallet activity will appear here." />
      )}
    </section>
  )
}
