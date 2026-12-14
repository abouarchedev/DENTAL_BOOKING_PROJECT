import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, MapPin } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import styles from './HomePage.module.css'

const CareCatalog = lazy(() => import('../../components/booking/CareCatalog'))

export default function HomePage() {
  const navigate = useNavigate()
  const catalog = useRef(null)
  const [showServices, setShowServices] = useState(false)
  const [services, setServices] = useState([])

  useEffect(() => {
    const controller = new AbortController()
    import('../../services/bookingService')
      .then(({ bookingService }) => bookingService.services({ signal: controller.signal }))
      .then(({ data }) => {
        if (!controller.signal.aborted && Array.isArray(data)) setServices(data)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  function startBooking(event) {
    event.preventDefault()
    const service = new FormData(event.currentTarget).get('service')
    navigate(service ? `/booking?service=${encodeURIComponent(service)}` : '/booking')
  }

  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      const frame = requestAnimationFrame(() => setShowServices(true))
      return () => cancelAnimationFrame(frame)
    }
    const observer = new IntersectionObserver(([section]) => {
      if (section.isIntersecting) {
        setShowServices(true)
        observer.disconnect()
      }
    }, { rootMargin: '200px 0px' })
    observer.observe(catalog.current)
    return () => observer.disconnect()
  }, [])

  return (
    <main className={styles.home}>
      <section className={styles.hero} aria-labelledby="home-title">
        <picture className={styles.heroImage}>
          <source media="(max-width: 640px)" srcSet="/clinic/hero-small.webp" />
          <img src="/clinic/hero.webp" alt="" width="1536" height="1024" fetchPriority="high" decoding="async" />
        </picture>
        <div className={styles.heroInner}>
          <div>
          <span className={styles.location}><MapPin size={15} aria-hidden="true" /> Cabinet dentaire · Casablanca</span>
          <h1 id="home-title">Le soin commence<br /> <em>par l’écoute.</em></h1>
          <p>Choisissez votre soin et réservez un créneau qui vous convient, directement en ligne.</p>
          <div className={styles.heroActions}>
            <Link className={styles.primary} to="/booking"><CalendarDays size={18} aria-hidden="true" /> Prendre rendez-vous <ArrowUpRight size={16} aria-hidden="true" /></Link>
            <Link className={styles.heroLink} to="/lookup">Retrouver un rendez-vous <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <a href="#soins" className={styles.scrollLink}>Découvrir les soins <ArrowDown size={16} aria-hidden="true" /></a>
          </div>
          <form className={styles.bookingCard} onSubmit={startBooking}>
            <CalendarDays size={27} aria-hidden="true" />
            <h2>Réserver une visite</h2>
            <p>Consultez les créneaux disponibles pour votre prochain soin.</p>
            <label htmlFor="hero-service">Soin souhaité</label>
            <select id="hero-service" name="service">
              <option value="">Choisir plus tard</option>
              {services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}
            </select>
            <button className={styles.primary}>Voir les disponibilités <ArrowRight size={16} aria-hidden="true" /></button>
          </form>
        </div>
      </section>

      <section ref={catalog} id="soins" className={styles.section} aria-labelledby="care-title">
        <div className={styles.sectionHeader}>
          <div>
            <h2 id="care-title">Les soins du cabinet</h2>
            <p className={styles.careIntro}>Choisissez un soin courant ou explorez le catalogue complet.</p>
          </div>
          <Link className={styles.catalogLink} to="/soins">Voir tous les soins <ArrowUpRight size={18} aria-hidden="true" /></Link>
        </div>
        {showServices && (
          <Suspense fallback={<p className={styles.catalogStatus} role="status">Chargement des soins…</p>}>
            <CareCatalog featured />
          </Suspense>
        )}
      </section>

      <section id="cabinet" className={styles.infoSection} aria-labelledby="clinic-title">
        <div className={styles.section}>
          <h2 id="clinic-title">Préparer votre visite</h2>
          <p className={styles.careIntro}>Choisissez votre soin, sélectionnez un créneau disponible et conservez votre référence après confirmation.</p>
          <p><Link to="/contact">Consulter les horaires du cabinet</Link></p>
          <div className={styles.questions}>
            <details>
              <summary>Comment retrouver mon rendez-vous ?</summary>
              <p>Utilisez la référence de réservation et le numéro de téléphone utilisé lors de la réservation. <Link to="/lookup">Retrouver un rendez-vous</Link></p>
            </details>
            <details>
              <summary>Puis-je modifier ma réservation ?</summary>
              <p>Ouvrez le suivi de votre rendez-vous pour vérifier si une demande de report ou d’annulation est possible.</p>
            </details>
            <details>
              <summary>Quand puis-je réserver ?</summary>
              <p>Le calendrier affiche les créneaux disponibles en heure locale de Casablanca. <Link to="/booking">Consulter les disponibilités</Link></p>
            </details>
          </div>
        </div>
      </section>

    </main>
  )
}
