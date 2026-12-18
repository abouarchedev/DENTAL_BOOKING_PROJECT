import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import HomeBookingForm from '../../components/booking/HomeBookingForm'
import styles from './HomePage.module.css'

const CareCatalog = lazy(() => import('../../components/booking/CareCatalog'))

export default function HomePage() {
  const catalog = useRef(null)
  const [showServices, setShowServices] = useState(false)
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
          <HomeBookingForm />
          <div className={styles.heroCopy}>
            <span className={styles.location}><MapPin size={15} aria-hidden="true" /> Cabinet dentaire · Casablanca</span>
            <h1 id="home-title">Le soin commence<br /> <em>par l’écoute.</em></h1>
            <p>Choisissez votre soin et réservez un créneau qui vous convient, directement en ligne.</p>
          </div>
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
