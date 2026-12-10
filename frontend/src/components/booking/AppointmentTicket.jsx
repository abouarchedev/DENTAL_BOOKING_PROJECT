import { CalendarDays, Clock3, MapPin, Ticket } from 'lucide-react'
import { formatCasablancaDate, formatCasablancaTime } from '../../utils/dateHelpers'
import { statusLabel } from '../../utils/statusHelpers'
import styles from './AppointmentTicket.module.css'

const statusClassNames = {
  confirmed: styles.confirmed,
  cancelled: styles.cancelled,
  completed: styles.completed,
  no_show: styles.noShow,
}

export default function AppointmentTicket({ appointment, service, onCancelRequest, onRescheduleRequest }) {
  const serviceName = service?.name || appointment.service || 'Soin dentaire'
  const statusClass = statusClassNames[appointment.status] || ''

  return (
    <article className={styles.ticket}>
      <header className={styles.ticketHeader}>
        <div className={styles.ticketBrand}>
          <span className={styles.ticketIcon}><Ticket size={19} /></span>
          <span>
            <strong>Dental Booking</strong>
            <small>Votre rendez-vous</small>
          </span>
        </div>
        <span className={`${styles.status} ${statusClass}`}>{statusLabel(appointment.status)}</span>
      </header>

      <div className={styles.ticketMain}>
        <span className={styles.referenceLabel}>Référence de réservation</span>
        <strong className={styles.reference}>{appointment.reference}</strong>
        <div className={styles.ticketDetails}>
          <div className={styles.detail}>
            <span className={styles.detailIcon}><CalendarDays size={17} /></span>
            <span><small>Date</small><strong>{formatCasablancaDate(appointment.start_at)}</strong></span>
          </div>
          <div className={styles.detail}>
            <span className={styles.detailIcon}><Clock3 size={17} /></span>
            <span>
              <small>Heure · Casablanca</small>
              <strong>{formatCasablancaTime(appointment.start_at)}{appointment.end_at ? ` – ${formatCasablancaTime(appointment.end_at)}` : ''}</strong>
            </span>
          </div>
          <div className={styles.detail}>
            <span className={styles.detailIcon}><MapPin size={17} /></span>
            <span><small>Service</small><strong>{serviceName}</strong></span>
          </div>
        </div>
      </div>

      <div className={styles.ticketPerforation}><span /><span /></div>

      <footer className={styles.ticketFooter}>
        <span>Présentez votre référence lors de votre arrivée au cabinet.</span>
        {(onCancelRequest || onRescheduleRequest) && appointment.status === 'confirmed' && (
          <div className={styles.ticketActions}>
            {onRescheduleRequest && (
              <button type="button" className={styles.changeButton} onClick={onRescheduleRequest}>
                Demander un changement
              </button>
            )}
            {onCancelRequest && (
              <button type="button" className={styles.cancelButton} onClick={onCancelRequest}>
                Demander l’annulation
              </button>
            )}
          </div>
        )}
      </footer>
    </article>
  )
}
