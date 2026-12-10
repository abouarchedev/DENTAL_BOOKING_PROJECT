export default function Loader({ label = 'Chargement...' }) {
  return <div className="muted" role="status">{label}</div>
}
