import { CalendarDays, Clock3, Stethoscope } from 'lucide-react'
import { formatCasablancaDate, formatCasablancaTime } from '../../utils/dateHelpers'
import styles from './BookingSummary.module.css'

export default function BookingSummary({ service, date, slot }) {
  return (
    <aside className={styles.summary}>
      <div className={styles.summaryTop}>
        <span className={styles.summaryIcon}><CalendarDays size={18} /></span>
        <span>Votre rendez-vous</span>
      </div>
      <div className={styles.summaryMain}>
        <span className={styles.summaryLabel}>Soin sélectionné</span>
        <strong className={styles.serviceName}>{service?.name || 'À choisir'}</strong>
        {service && (
          <span className={styles.serviceMeta}>
            <Stethoscope size={14} /> {service.duration_minutes} min
          </span>
        )}
      </div>
      <div className={styles.summaryRow}>
        <span><CalendarDays size={15} /> Date</span>
        <strong>{date ? formatCasablancaDate(date) : 'À choisir'}</strong>
      </div>
      <div className={styles.summaryRow}>
        <span><Clock3 size={15} /> Heure</span>
        <strong>{slot ? formatCasablancaTime(slot.start_at) : 'À choisir'}</strong>
      </div>
      <div className={styles.summaryTotal}>
        <span>Tarif du soin</span>
        <strong>{service?.price ? `${service.price} MAD` : 'Selon le soin'}</strong>
      </div>
      <p className={styles.summaryNote}>Le rendez-vous est confirmé après validation de votre réservation.</p>
    </aside>
  )
}
