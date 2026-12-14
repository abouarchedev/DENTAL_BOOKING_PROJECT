import { Suspense, useEffect, useState } from 'react'
import { ArrowUpRight, Clock3, MapPin, Menu, Stethoscope, X } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import Loader from '../components/common/Loader'
import styles from './PublicLayout.module.css'

const navigation = [
  { label: 'Accueil', to: '/' },
  { label: 'Nos soins', to: '/soins' },
  { label: 'Mon rendez-vous', to: '/lookup' },
  { label: 'Espace patient', to: '/patient' },
]
const currentYear = new Date().getFullYear()

export default function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    if (location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
    }
  }, [location.pathname, location.hash])

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.navInner}>
          <Link className={styles.brand} to="/" onClick={() => setMenuOpen(false)} aria-label="Dental Booking, accueil">
            <span className={styles.brandMark}><Stethoscope size={21} aria-hidden="true" /></span>
            <span className={styles.brandCopy}><strong>Dental Booking</strong><small>Cabinet dentaire à Casablanca</small></span>
          </Link>
          <nav className={styles.desktopNav} aria-label="Navigation principale">
            {navigation.map(({ label, to }) => (
              <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}>{label}</NavLink>
            ))}
          </nav>
          <div className={styles.navActions}>
            <Link className={`btn btn-primary ${styles.navCta}`} to="/booking">Réserver <ArrowUpRight size={16} aria-hidden="true" /></Link>
          </div>
          <button className={styles.menuButton} type="button" aria-expanded={menuOpen} aria-controls="public-mobile-navigation"
            aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setMenuOpen((open) => !open)}>
            {menuOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
          </button>
        </div>
        {menuOpen && (
          <nav id="public-mobile-navigation" className={styles.mobileNav} aria-label="Navigation mobile">
            {navigation.map(({ label, to }) => <NavLink key={to} to={to} end={to === '/'} onClick={() => setMenuOpen(false)}>{label}</NavLink>)}
          </nav>
        )}
      </header>
      <div className={styles.content} key={location.pathname}>
        <Suspense fallback={<Loader label="Chargement de la page…" />}><Outlet /></Suspense>
      </div>
      <footer className={styles.footer}>
        <div className={styles.footerMain}>
          <div className={styles.footerBrandBlock}>
            <Link className={styles.brand} to="/"><span className={styles.brandMark}><Stethoscope size={21} aria-hidden="true" /></span><strong>Dental Booking</strong></Link>
            <p>Prise de rendez-vous en ligne pour votre visite au cabinet.</p>
          </div>
          <div className={styles.footerColumn}>
            <h2>Le cabinet</h2>
            <span><MapPin size={16} aria-hidden="true" /> Casablanca, Maroc</span>
            <Link to="/contact"><Clock3 size={16} aria-hidden="true" /> Horaires du cabinet</Link>
            <Link to="/cabinet">À propos du cabinet</Link>
            <Link to="/dentistes">Notre équipe</Link>
            <Link to="/#cabinet">Questions fréquentes</Link>
          </div>
          <div className={styles.footerColumn}>
            <h2>Rendez-vous</h2>
            <Link to="/booking">Réserver <ArrowUpRight size={14} aria-hidden="true" /></Link>
            <Link to="/lookup">Suivre un rendez-vous <ArrowUpRight size={14} aria-hidden="true" /></Link>
            <Link to="/confidentialite">Confidentialité</Link>
            <Link to="/conditions">Conditions d’utilisation</Link>
          </div>
        </div>
        <div className={styles.footerBottom}>© {currentYear} Dental Booking</div>
      </footer>
    </div>
  )
}
