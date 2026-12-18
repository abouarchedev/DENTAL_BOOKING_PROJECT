import { Suspense, useState } from 'react'
import { CalendarDays, CalendarRange, ChartNoAxesCombined, Clock3, Inbox, Menu, Search, Settings2, Stethoscope, UsersRound, X, LogOut } from 'lucide-react'
import { matchPath, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import useAuth from '../hooks/useAuth'
import Alert from '../components/common/Alert'
import Loader from '../components/common/Loader'
import '../styles/dashboard.css'

const links = [
  { label: 'Vue d’ensemble', to: '/admin', icon: ChartNoAxesCombined },
  { label: 'Rendez-vous', to: '/admin/appointments', icon: CalendarDays },
  { label: 'Demandes', to: '/admin/appointment-requests', icon: Inbox, roles: ['secretary', 'admin'] },
  { label: 'Patients', to: '/admin/patients', icon: UsersRound },
  { label: 'Services', to: '/admin/services', icon: Stethoscope, roles: ['dentist', 'admin'] },
  { label: 'Planning', to: '/admin/planning', icon: CalendarRange },
  { label: 'Horaires', to: '/admin/schedule-settings', icon: Clock3, roles: ['dentist', 'admin'] },
  { label: 'Comptes', to: '/admin/users', icon: Settings2, roles: ['admin'] },
]

function roleLabel(role) {
  return { dentist: 'Dentiste', secretary: 'Secrétaire', admin: 'Administration' }[role] ?? ''
}

export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [menuOpen, setMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const visibleLinks = links.filter((link) => !link.roles || link.roles.includes(user?.role))
  const title = visibleLinks.find((link) => link.to === location.pathname)?.label || 'Espace professionnel'
  const showAppointmentSearch = matchPath('/admin/appointments', location.pathname)
  const search = searchParams.get('search') || ''

  const submitSearch = (event) => {
    event.preventDefault()
    const query = new FormData(event.currentTarget).get('search').trim()
    navigate(query ? `/admin/appointments?search=${encodeURIComponent(query)}` : '/admin/appointments')
    setMenuOpen(false)
  }

  async function handleLogout() {
    setLoggingOut(true)
    setLogoutError('')
    try {
      await logout()
    } catch {
      setLogoutError('La déconnexion a échoué. Réessayez.')
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div className={`workspace-shell ${menuOpen ? 'workspace-menu-open' : ''}`}>
      {menuOpen && (
        <button className="workspace-overlay" type="button" aria-label="Fermer le menu" onClick={() => setMenuOpen(false)} />
      )}
      <aside className="workspace-sidebar">
        <NavLink className="workspace-brand" to="/admin" onClick={() => setMenuOpen(false)}>
          <span className="workspace-brand-mark"><Stethoscope size={21} /></span>
          <span><strong>Dental</strong><small>ESPACE CABINET</small></span>
        </NavLink>
        <div className="workspace-nav-label">Espace de travail</div>
        <nav className="workspace-nav" aria-label="Navigation du cabinet">
          {visibleLinks.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              end={to === '/admin'}
              to={to}
              className={({ isActive }) => `workspace-nav-link ${isActive ? 'is-active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={19} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="workspace-sidebar-footer">
          <span className="workspace-sidebar-note"><Settings2 size={16} /> Espace de soins</span>
          <span>Vos patients, sereinement.</span>
        </div>
      </aside>

      <div className="workspace-main">
        <header className="workspace-topbar">
          <button
            className="workspace-menu-toggle"
            type="button"
            aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="workspace-heading">
            <span className="workspace-topbar-overline">CABINET DENTAIRE</span>
            <h1>{title}</h1>
          </div>
          {showAppointmentSearch && (
            <form className="workspace-search" role="search" onSubmit={submitSearch}>
              <Search size={17} aria-hidden="true" />
              <input
                aria-label="Rechercher un rendez-vous"
                placeholder="Rechercher un patient..."
                key={search}
                name="search"
                maxLength={100}
                defaultValue={search}
              />
              <kbd>↵</kbd>
            </form>
          )}
          <div className="workspace-user">
            <span className="workspace-role">{roleLabel(user?.role)}</span>
            <NavLink className="workspace-user-avatar" to="/profile" aria-label="Mon profil">{(user?.name || 'U').slice(0, 1)}</NavLink>
            <NavLink className="workspace-user-name" to="/profile">{user?.name || 'Mon profil'}</NavLink>
            <button className="workspace-logout" type="button" aria-label="Se déconnecter" title="Se déconnecter" disabled={loggingOut} onClick={handleLogout}>
              <LogOut size={18} />
            </button>
          </div>
        </header>
        <main className="workspace-content">
          {logoutError && <Alert tone="error">{logoutError}</Alert>}
          <Suspense fallback={<Loader label="Chargement de la page…" />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
