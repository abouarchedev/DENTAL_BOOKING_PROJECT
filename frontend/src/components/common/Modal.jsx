export default function Modal({ title, children, onClose }) {
  if (!title) return null
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal"><button onClick={onClose}>×</button><h3>{title}</h3>{children}</div>
    </div>
  )
}
