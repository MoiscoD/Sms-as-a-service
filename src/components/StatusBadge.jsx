export default function StatusBadge({ status }) {
  const value = (status || 'unknown').toLowerCase()
  return <span className={`status-badge status-${value}`}>{value.replace(/_/g, ' ')}</span>
}
