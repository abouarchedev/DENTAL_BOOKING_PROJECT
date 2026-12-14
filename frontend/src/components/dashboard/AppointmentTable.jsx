import { useEffect, useState } from 'react'
import Badge from '../common/Badge'
import { CalendarCheck2, CalendarClock, Check, UserRound, UserRoundX, X } from 'lucide-react'
import { formatCasablancaDate, formatCasablancaTime, getCasablancaDateKey } from '../../utils/dateHelpers'
import { appointmentStatus, statusLabel, statusTone } from '../../utils/statusHelpers'

function patientName(patient) {
  return [patient?.first_name, patient?.last_name].filter(Boolean).join(' ') || 'Patient'
}

export default function AppointmentTable({
  appointments = [],
  role,
  onCheckIn,
  onCancel,
  onReschedule,
  onNoShow,
  busyId,
  showDate = false,
}) {
  const [now, setNow] = useState(Date.now)
  const today = getCasablancaDateKey(new Date(now))
  const administrative = role === 'secretary' || role === 'admin'
  const showActions = administrative || (role === 'dentist' && Boolean(onNoShow))

  useEffect(() => {
    if (!showActions) return
    const timer = window.setInterval(() => setNow(Date.now()), 15_000)
    return () => window.clearInterval(timer)
  }, [showActions])

  return (
    <div className="workspace-table-scroll">
      <table className="workspace-table">
        <thead>
          <tr>
            <th>{showDate ? 'Date & heure' : 'Heure'}</th>
            <th>Patient</th>
            <th>Soin</th>
            <th>Statut</th>
            {showActions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {appointments.map((item) => {
            const status = appointmentStatus(item)
            const date = getCasablancaDateKey(new Date(item.start_at))
            const canCheckIn = administrative
              && item.status === 'confirmed'
              && !item.checked_in_at
              && date === today
            const canCancel = administrative
              && item.status === 'confirmed'
              && !item.consultation_started_at
              && Date.parse(item.start_at) > now
            const canReschedule = Boolean(onReschedule && canCancel && !item.checked_in_at)
            const canMarkNoShow = role === 'dentist' && onNoShow && item.status === 'confirmed'
              && !item.checked_in_at && Date.parse(item.start_at) <= now

            return (
              <tr key={item.id}>
                <td>
                  <strong>{formatCasablancaTime(item.start_at)}</strong>
                  {showDate && <small>{formatCasablancaDate(item.start_at)}</small>}
                </td>
                <td>
                  <span className="workspace-patient">
                    <span className="workspace-avatar"><UserRound size={15} /></span>
                    <span><strong>{patientName(item.patient)}</strong><small>{item.patient?.phone || '—'}</small></span>
                  </span>
                </td>
                <td>{item.service?.name || '—'}</td>
                <td><Badge tone={`workspace-status workspace-status--${statusTone(status)}`}>{statusLabel(status)}</Badge></td>
                {showActions && (
                  <td>
                    <div className="workspace-row-actions">
                      {canCheckIn && (
                        <button
                          className="workspace-icon-button workspace-check-in"
                          type="button"
                          aria-label={`Enregistrer l’arrivée de ${patientName(item.patient)}`}
                          disabled={busyId != null}
                          onClick={() => onCheckIn(item)}
                        >
                          <Check size={16} /> Arrivée
                        </button>
                      )}
                      {canCancel && (
                        <button
                          className="workspace-icon-button workspace-cancel"
                          type="button"
                          aria-label={`Annuler le rendez-vous de ${patientName(item.patient)}`}
                          disabled={busyId != null}
                          onClick={(event) => onCancel(item, event.currentTarget)}
                        >
                          <X size={16} /> Annuler
                        </button>
                      )}
                      {canReschedule && (
                        <button className="workspace-icon-button" type="button" disabled={busyId != null}
                          aria-label={`Déplacer le rendez-vous de ${patientName(item.patient)}`}
                          onClick={() => onReschedule(item)}>
                          <CalendarClock size={16} aria-hidden="true" /> Déplacer
                        </button>
                      )}
                      {canMarkNoShow && (
                        <button className="workspace-icon-button workspace-cancel" type="button" disabled={busyId != null}
                          aria-label={`Marquer ${patientName(item.patient)} absent`}
                          onClick={(event) => onNoShow(item, event.currentTarget)}>
                          <UserRoundX size={16} aria-hidden="true" /> Marquer absent
                        </button>
                      )}
                      {!canCheckIn && !canCancel && !canMarkNoShow && (
                        <span className="workspace-no-action"><CalendarCheck2 size={15} /> Aucune action</span>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
      {appointments.length === 0 && (
        <div className="workspace-empty-inline">Aucun rendez-vous pour cette sélection.</div>
      )}
    </div>
  )
}
