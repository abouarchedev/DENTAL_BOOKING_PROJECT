import { Check, Clock3, Play, Stethoscope, UserRound } from 'lucide-react'
import { formatCasablancaTime } from '../../utils/dateHelpers'

function patientName(patient) {
  return [patient?.first_name, patient?.last_name].filter(Boolean).join(' ') || 'Patient'
}

export default function WaitingRoomList({ appointments = [], active, disabled, onStart, onComplete }) {
  if (!active && appointments.length === 0) {
    return (
      <div className="workspace-waiting-empty">
        <span><Clock3 size={19} /></span>
        <strong>La salle d’attente est calme</strong>
        <p>Les arrivées enregistrées aujourd’hui apparaîtront ici.</p>
      </div>
    )
  }

  return (
    <div className="workspace-waiting-list">
      {active && (
        <div className="workspace-waiting-item workspace-active-consultation">
          <span className="workspace-avatar"><Stethoscope size={16} aria-hidden="true" /></span>
          <div className="workspace-waiting-name">
            <span>En consultation depuis {formatCasablancaTime(active.consultation_started_at)}</span>
            <strong>{patientName(active.patient)}</strong>
            <span>{active.estimated_remaining_minutes == null ? 'Durée prévue dépassée' : `Reste estimé : ≈ ${active.estimated_remaining_minutes} min`}</span>
          </div>
          {onComplete && <button className="workspace-icon-button workspace-check-in" type="button" disabled={disabled} onClick={() => onComplete(active.id)}>
            <Check size={16} aria-hidden="true" /> Terminer
          </button>}
        </div>
      )}
      {appointments.length > 0 && <p className="workspace-waiting-count">{appointments.length} en attente · Temps indicatifs</p>}
      {appointments.map((appointment) => (
        <div className="workspace-waiting-item" key={appointment.id}>
          <span className="workspace-avatar"><UserRound size={16} /></span>
          <div className="workspace-waiting-name">
            <strong>{patientName(appointment.patient)}</strong>
            <span>{appointment.service?.name || 'Rendez-vous'} · Arrivée à {formatCasablancaTime(appointment.checked_in_at)}</span>
          </div>
          <span className="workspace-arrival"><Clock3 size={13} aria-hidden="true" /> {
            appointment.estimated_wait_minutes == null ? 'Attente indéterminée'
              : appointment.estimated_wait_minutes === 0 ? 'Disponible maintenant'
                : `≈ ${appointment.estimated_wait_minutes} min`
          }</span>
          {onStart && !active && (
            <button className="workspace-icon-button workspace-check-in" type="button" disabled={disabled}
              aria-label={`Démarrer la consultation de ${patientName(appointment.patient)}`} onClick={() => onStart(appointment.id)}>
              <Play size={15} aria-hidden="true" /> Démarrer
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
