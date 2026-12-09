export default function EmptyState({ title, detail, icon = '🪪' }) {
  return <div className="empty-state"><span className="empty-icon">{icon}</span><strong>{title}</strong><p>{detail}</p></div>
}
