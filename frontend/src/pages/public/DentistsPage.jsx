import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { bookingService } from '../../services/bookingService'
import styles from './HomePage.module.css'

export default function DentistsPage() {
  const { dentistId } = useParams()
  const [state, setState] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    bookingService.dentists({ signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setState({ dentists: data })
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ error: true })
      })
    return () => controller.abort()
  }, [])

  const dentist = state?.dentists?.find((item) => String(item.id) === dentistId)

  return (
    <main className={styles.section}>
      <h1>{dentist?.name || 'Les dentistes du cabinet'}</h1>
      {!state && <p role="status">Chargement de l’équipe…</p>}
      {state?.error && <p role="alert">La liste des dentistes est temporairement indisponible.</p>}
      {state?.dentists?.length === 0 && <p>Aucun dentiste n’est actuellement ouvert à la réservation.</p>}
      {state?.dentists?.length > 0 && !dentistId && (
        <ul className={styles.questions}>
          {state.dentists.map((item) => <li key={item.id}><Link to={`/dentistes/${item.id}`}>{item.name}</Link></li>)}
        </ul>
      )}
      {dentistId && state?.dentists && !dentist && <p>Ce dentiste ne figure plus dans l’équipe disponible.</p>}
      {dentist && <Link className={styles.primary} to={`/booking?dentist=${dentist.id}`}>Réserver avec ce dentiste</Link>}
    </main>
  )
}
