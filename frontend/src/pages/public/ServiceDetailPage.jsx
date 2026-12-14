import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { bookingService } from '../../services/bookingService'
import { formatServicePrice } from '../../utils/serviceCatalog'
import styles from './HomePage.module.css'

export default function ServiceDetailPage() {
  const { serviceId } = useParams()
  const [state, setState] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    bookingService.services({ signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setState({ serviceId, service: data.find((item) => String(item.id) === serviceId) })
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ serviceId, error: true })
      })
    return () => controller.abort()
  }, [serviceId])

  const current = state?.serviceId === serviceId ? state : null
  return (
    <main className={styles.section}>
      <Link to="/soins">Retour au catalogue</Link>
      {!current && <p role="status">Chargement du soin…</p>}
      {current?.error && <p role="alert">Le catalogue est temporairement indisponible.</p>}
      {current && !current.error && !current.service && <h1>Soin indisponible</h1>}
      {current?.service && (
        <>
          <h1>{current.service.name}</h1>
          <p>{current.service.description}</p>
          <p>{current.service.duration_minutes} min · {formatServicePrice(current.service.price)}</p>
          <Link className={styles.primary} to={`/booking?service=${serviceId}`}>Réserver ce soin</Link>
        </>
      )}
    </main>
  )
}
