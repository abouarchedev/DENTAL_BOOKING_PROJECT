import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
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
          <span className={styles.location}><MapPin size={15} aria-hidden="true" /> Cabinet dentaire · Casablanca</span>
          <h1 id="home-title">Le soin commence<br /> <em>par l’écoute.</em></h1>
          <p>Choisissez votre soin et réservez un créneau qui vous convient, directement en ligne.</p>
          <div className={styles.heroActions}>
            <Link className={styles.primary} to="/booking"><CalendarDays size={18} aria-hidden="true" /> Prendre rendez-vous <ArrowUpRight size={16} aria-hidden="true" /></Link>
            <Link className={styles.heroLink} to="/lookup">Retrouver un rendez-vous <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <a href="#soins" className={styles.scrollLink}>Découvrir les soins <ArrowDown size={16} aria-hidden="true" /></a>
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

    </main>
  )
}
