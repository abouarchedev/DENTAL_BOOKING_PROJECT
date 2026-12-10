export default function StatCard({ label, value, description, icon: Icon }) {
  return (
    <article className="workspace-stat">
      <div className="workspace-stat-top">
        <span>{label}</span>
        <span className="workspace-stat-icon"><Icon size={19} aria-hidden="true" /></span>
      </div>
      <strong>{value}</strong>
      <small>{description}</small>
    </article>
  )
}
