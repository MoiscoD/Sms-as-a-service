import { currency } from './utils'
import EmptyState from './EmptyState'
import StatusBadge from './StatusBadge'
import DashboardTransactions from './DashboardTransactions'

export default function DashboardPage({ data, onNavigate, servicesUnlocked }) {
  const summary = data?.dashboard?.summary || {}
  const recentCampaigns = data?.dashboard?.recentCampaigns || []
  const recentTransactions = data?.walletTransactions || []
  const balance = data?.wallet?.balance
  const stats = [
    { label: 'Total contacts', value: summary.contacts, icon: '◉', tone: 'purple' },
    { label: 'Campaigns', value: summary.campaigns, icon: '▤', tone: 'blue' },
    { label: 'Messages delivered', value: summary.sent, icon: '↗', tone: 'green' },
    { label: 'Failed messages', value: summary.failed, icon: '!', tone: 'orange' },
  ]

  return (
    <>
      <section className="welcome-panel">
        <div>
          <p className="eyebrow">YOUR MESSAGING OVERVIEW</p>
          <h2>Make every message count.</h2>
          <p>Manage your audience, launch campaigns, and keep an eye on delivery.</p>
          <button className="button button-light" onClick={() => onNavigate('campaigns')} disabled={!servicesUnlocked}>
            {servicesUnlocked ? 'Create a campaign' : 'Verify email to use services'} <span aria-hidden="true">→</span>
          </button>
        </div>
        <div className="welcome-art" aria-hidden="true">
          <div className="art-bubble bubble-one">SMS</div>
          <div className="art-bubble bubble-two">📞</div>
          <div className="art-phone"><span /><span /><span /></div>
        </div>
      </section>

      <section className="stats-grid" aria-label="Account summary">
        {stats.map((stat) => (
          <article className="stat-card" key={stat.label}>
            <div className={`stat-icon ${stat.tone}`}>{stat.icon}</div>
            <div>
              <p>{stat.label}</p>
              <strong>{Number(stat.value) || 0}</strong>
            </div>
          </article>
        ))}
      </section>

      <section className={`dashboard-lower ${servicesUnlocked ? '' : 'dashboard-lower-wallet-only'}`}>
        <article className="panel wallet-teaser">
          <div className="wallet-teaser-icon">₦</div>
          <p className="eyebrow">WALLET BALANCE</p>
          <strong>{balance === undefined ? '—' : currency(balance)}</strong>
          <p className="muted">Top up your wallet to send campaigns.</p>
          <button className="button button-primary button-wide" onClick={() => onNavigate('wallet')} disabled={!servicesUnlocked}>
            Add funds
          </button>
        </article>

        <article className="panel recent-panel">
          <div className="panel-heading">
            <div>
              <h3>Recent campaigns</h3>
              <p className="muted">A quick look at your latest activity.</p>
            </div>
            <button className="text-button" onClick={() => onNavigate('campaigns')} disabled={!servicesUnlocked}>View all</button>
          </div>
          {recentCampaigns.length ? (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Campaign</th><th>Status</th><th>Recipients</th><th>Delivered</th></tr></thead>
                <tbody>
                  {recentCampaigns.map((campaign) => (
                    <tr key={campaign.id}>
                      <td className="primary-cell">{campaign.name}</td>
                      <td><StatusBadge status={campaign.status} /></td>
                      <td>{campaign.total_recipients || 0}</td>
                      <td>{campaign.total_sent || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <EmptyState title="No campaigns yet" detail="Create a campaign to see activity here." icon="🪪" />}
        </article>
      </section>
      {servicesUnlocked && (
        <DashboardTransactions
          transactions={recentTransactions}
          onViewAll={() => onNavigate('wallet')}
        />
      )}
    </>
  )
}
