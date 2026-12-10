import { useEffect, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { bookingService } from '../../services/bookingService'
import styles from '../../pages/public/HomePage.module.css'

const price = new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' })

export default function HomeServices() {
  const [state, setState] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    bookingService.services({ signal: controller.signal })
      .then(({ data }) => {
        if (!Array.isArray(data)) throw new Error('Catalogue invalide')
        if (!controller.signal.aborted) setState({ services: data })
      })
      .catch(() => { if (!controller.signal.aborted) setState({ error: true }) })
    return () => controller.abort()
  }, [])

  if (!state) return <p className={styles.catalogStatus} role="status">Chargement des soins…</p>
  if (state.error) return <p className={styles.catalogStatus}>Le catalogue est momentanément indisponible. <Link className={styles.textLink} to="/booking">Accéder à la réservation</Link></p>
  if (!state.services.length) return <p className={styles.catalogStatus}>Aucun soin n’est proposé à la réservation pour le moment.</p>

  return (
    <div className={styles.serviceGrid}>
      {state.services.map((service) => (
        <Link className={styles.service} key={service.id} to={`/booking?service=${service.id}`}>
          <h3>{service.name}</h3>
          {service.description && <p>{service.description}</p>}
          <div className={styles.serviceMeta}><span>{service.duration_minutes} min · {price.format(service.price)}</span><ArrowUpRight size={18} aria-hidden="true" /></div>
        </Link>
      ))}
    </div>
  )
}
