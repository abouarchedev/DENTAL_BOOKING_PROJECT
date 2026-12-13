import { useEffect, useState } from 'react'
import { ArrowUpRight, Clock3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatServicePrice, groupServices, serviceCategory } from '../../utils/serviceCatalog'
import { bookingService } from '../../services/bookingService'
import styles from './ServiceCatalog.module.css'

const featuredCare = [
  ['Consultation dentaire', '/clinic/care-consultation.webp'],
  ['Détartrage et polissage', '/clinic/care-hygiene.webp'],
  ['Traitement de carie au composite', '/clinic/care-restoration.webp'],
  ['Bilan orthodontique', '/clinic/care-orthodontics.webp'],
]

function CareCard({ service, thumbnail }) {
  return (
    <Link className={styles.card} to={`/booking?service=${service.id}`}>
      {thumbnail && <img className={styles.thumbnail} src={thumbnail} alt="" width="480" height="320" loading="lazy" decoding="async" />}
      <div className={styles.cardBody}>
        {thumbnail && <span className={styles.category}>{serviceCategory(service)}</span>}
        <h3>{service.name}</h3>
        {service.description && <p className={styles.description}>{service.description}</p>}
        <div className={styles.cardFooter}>
          <div><strong>{formatServicePrice(service.price)}</strong><span className={styles.duration}><Clock3 size={13} aria-hidden="true" /> {service.duration_minutes} min</span></div>
          <span className={styles.cardAction}>Réserver <ArrowUpRight size={15} aria-hidden="true" /></span>
        </div>
      </div>
    </Link>
  )
}

export default function CareCatalog({ featured = false }) {
  const [state, setState] = useState(null)
  const [category, setCategory] = useState(null)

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

  if (!state) return <p className={styles.status} role="status">Chargement des soins…</p>
  if (state.error) return <p className={styles.status}>Le catalogue est momentanément indisponible.</p>
  if (!state.services.length) return <p className={styles.status}>Aucun soin n’est ouvert à la réservation en ligne actuellement.</p>

  if (featured) {
    const picks = featuredCare.flatMap(([name, thumbnail]) => {
      const service = state.services.find((item) => item.name === name)
      return service ? [{ service, thumbnail }] : []
    })
    for (const service of state.services) {
      if (picks.length === 4) break
      if (!picks.some((pick) => pick.service.id === service.id)) picks.push({ service })
    }
    return (
      <div className={styles.featuredGrid}>
        {picks.map(({ service, thumbnail }) => <CareCard key={service.id} service={service} thumbnail={thumbnail} />)}
      </div>
    )
  }

  const groups = groupServices(state.services)
  const selected = category ?? groups[0].name
  return (
    <>
      <div className={styles.filterBar}>
        <label className={styles.filterLabel}>Catégorie
          <select value={selected} onChange={(event) => setCategory(event.target.value)}>
            <option value="">Toutes les catégories</option>
            {groups.map((group) => <option key={group.name} value={group.name}>{group.name} ({group.services.length})</option>)}
          </select>
        </label>
        <span>{state.services.length} soins au catalogue</span>
      </div>
      {groups.filter((group) => !selected || group.name === selected).map((group) => (
        <section key={group.name} className={styles.group} aria-label={group.name}>
          <h2>{group.name}</h2>
          <div className={styles.grid}>
            {group.services.map((service) => <CareCard key={service.id} service={service} />)}
          </div>
        </section>
      ))}
    </>
  )
}
