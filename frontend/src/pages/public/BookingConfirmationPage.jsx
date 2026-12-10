import { CircleCheck, Search } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import AppointmentTicket from '../../components/booking/AppointmentTicket'
import styles from './BookingConfirmationPage.module.css'

export default function BookingConfirmationPage() {
  const { state } = useLocation()
  const appointment = state?.appointment
  const service = state?.service

  if (!appointment?.reference) {
    return (
      <main className={styles.page}>
        <section className={styles.missingCard}>
          <span className={styles.missingIcon}><Search size={22} /></span>
          <h1>Aucun rendez-vous à afficher</h1>
          <p>Pour protéger vos informations, les détails de réservation ne sont affichés qu’après confirmation. Vous pouvez retrouver un rendez-vous avec sa référence et votre numéro de téléphone.</p>
          <div className={styles.actions}>
            <Link className="btn btn-primary" to="/lookup">Retrouver mon rendez-vous</Link>
            <Link className={styles.backLink} to="/booking">Réserver un créneau</Link>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className={styles.page}>
      <section className={styles.confirmation}>
        <div className={styles.successHeading}>
          <span className={styles.successIcon}><CircleCheck size={25} /></span>
          <span className={styles.eyebrow}>C’est confirmé</span>
          <h1>Votre rendez-vous est réservé.</h1>
          <p>Gardez votre référence : elle vous permettra de retrouver votre rendez-vous à tout moment.</p>
        </div>
        <AppointmentTicket appointment={appointment} service={service} />
        <Link className={styles.lookupLink} to="/lookup">
          Consulter ou gérer mon rendez-vous <Search size={15} />
        </Link>
      </section>
    </main>
  )
}
