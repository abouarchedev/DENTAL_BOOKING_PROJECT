import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import useAuth from '../../hooks/useAuth'
import api from '../../services/api'
import { appointmentStatus, statusLabel } from '../../utils/statusHelpers'
import PatientChangeForm from '../../components/booking/PatientChangeForm'

const appointmentDate = new Intl.DateTimeFormat('fr-MA', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Africa/Casablanca',
})

export default function PatientPage() {
  const { user, logout } = useAuth()
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [change, setChange] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    api.get('/me/appointments', { params: { page }, signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResult(data)
      })
      .catch((requestError) => {
        if (controller.signal.aborted) return
        setError(requestError.response?.status === 401
          ? 'Votre session a expiré. Reconnectez-vous.'
          : 'Impossible de charger les rendez-vous.')
      })
    return () => controller.abort()
  }, [page])

  function goToPage(nextPage) {
    setChange(null)
    setError('')
    setResult(null)
    setPage(nextPage)
  }

  function markPending(appointmentId) {
    setResult((current) => ({
      ...current,
      data: current.data.map((appointment) => appointment.id === appointmentId
        ? { ...appointment, has_pending_change: true, can_request_change: false }
        : appointment),
    }))
    setChange(null)
  }

  return (
    <main className="auth-page">
      <section className="auth-card patient-portal">
        <h1>Mes rendez-vous</h1>
        <p><Link to="/profile">{user.name} · Mon profil</Link></p>
        <p><Link className="btn btn-primary" to="/booking">Réserver un rendez-vous</Link></p>
        {error && <p role="alert">{error}</p>}
        {!error && !result && <p role="status">Chargement des rendez-vous…</p>}
        {result?.data.length === 0 && <p>Vous n’avez aucun rendez-vous.</p>}
        {result?.data.length > 0 && (
          <ul className="patient-appointment-list">
            {result.data.map((appointment) => (
              <li key={appointment.id} className="patient-appointment">
                <strong>{appointment.service.name}</strong>
                {' · '}{appointmentDate.format(new Date(appointment.start_at))}
                {' · '}{statusLabel(appointmentStatus(appointment))}
                {appointment.dentist && ` · ${appointment.dentist.name}`}
                {appointment.has_pending_change && <p role="status">Demande en cours de traitement</p>}
                {appointment.can_request_change && (
                  <div className="d-flex flex-wrap gap-2">
                    <button className="btn btn-secondary" onClick={() => setChange({ appointment, type: 'reschedule' })}>Demander un report</button>
                    <button className="btn btn-secondary" onClick={() => setChange({ appointment, type: 'cancellation' })}>Demander une annulation</button>
                  </div>
                )}
                {change?.appointment.id === appointment.id && (
                  <PatientChangeForm
                    key={`${appointment.id}:${change.type}`}
                    appointment={appointment}
                    type={change.type}
                    onClose={() => setChange(null)}
                    onSubmitted={() => markPending(appointment.id)}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
        {result?.meta.last_page > 1 && (
          <nav aria-label="Pages des rendez-vous">
            <button disabled={page === 1} onClick={() => goToPage(page - 1)}>Précédent</button>
            <button disabled={page >= result.meta.last_page} onClick={() => goToPage(page + 1)}>Suivant</button>
          </nav>
        )}
        <button className="btn" onClick={() => logout().catch(() => setError('Déconnexion impossible. Réessayez.'))}>
          Se déconnecter
        </button>
      </section>
    </main>
  )
}
