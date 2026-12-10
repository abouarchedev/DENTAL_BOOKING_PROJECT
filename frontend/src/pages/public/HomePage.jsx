import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, MapPin, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import styles from './HomePage.module.css'

const HomeServices = lazy(() => import('../../components/booking/HomeServices'))

function ClinicFilm({ poster, title, source }) {
  const [playing, setPlaying] = useState(false)

  return (
    <figure className={styles.film}>
      {playing ? (
        <video aria-label={title} poster={poster} src={source} controls autoPlay playsInline muted preload="metadata" />
      ) : (
        <button type="button" className={styles.filmButton} onClick={() => setPlaying(true)} aria-label={`Lire la vidéo : ${title}`}>
          <img src={poster} alt="" loading="lazy" decoding="async" width="900" height="600" />
          <span><Play size={15} aria-hidden="true" /> Lire la vidéo</span>
        </button>
      )}
      <figcaption>{title} · Visuel d’illustration</figcaption>
    </figure>
  )
}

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
          <h2 id="care-title">Les soins du cabinet</h2>
          <Link className={styles.textLink} to="/booking">Réserver un soin <ArrowUpRight size={18} aria-hidden="true" /></Link>
        </div>
        {showServices && (
          <Suspense fallback={<p className={styles.catalogStatus} role="status">Chargement des soins…</p>}>
            <HomeServices />
          </Suspense>
        )}
      </section>

      <section className={styles.clinic} aria-labelledby="clinic-title">
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 id="clinic-title">Votre visite <em>au cabinet.</em></h2>
            <span className={styles.clinicLocation}><MapPin size={17} aria-hidden="true" /> Casablanca, Maroc</span>
          </div>
          <div className={styles.filmGrid}>
            <ClinicFilm poster="/clinic/reception.webp" source="/clinic/reception.mp4" title="L’espace d’accueil" />
            <ClinicFilm poster="/clinic/consultation.webp" source="/clinic/consultation.mp4" title="Un moment de consultation" />
          </div>
        </div>
      </section>
    </main>
  )
}
