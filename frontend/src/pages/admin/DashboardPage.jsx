import { useEffect, useState } from 'react'
import { CalendarCheck2, CalendarX2, CheckCircle2, Clock3, UserRound, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import AppointmentTable from '../../components/dashboard/AppointmentTable'
import ActivityOverview from '../../components/dashboard/ActivityOverview'
import StatCard from '../../components/dashboard/StatCard'
import WaitingRoomPanel from '../../components/dashboard/WaitingRoomPanel'
import Alert from '../../components/common/Alert'
import { adminService } from '../../services/adminService'
import { getAdminError } from '../../utils/adminData'
import { formatCasablancaDate } from '../../utils/dateHelpers'
import useAuth from '../../hooks/useAuth'

export default function DashboardPage() {
  const { user } = useAuth()
  const [dashboard, setDashboard] = useState(null)
  const [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    adminService.dashboard()
      .then(({ data: dashboard }) => {
        if (!active) return
        setDashboard(dashboard)
        setError('')
      })
      .catch((requestError) => {
        if (active) setError(getAdminError(requestError, 'Impossible de charger les données du cabinet.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [revision])

  return (
    <div className="workspace-page">
      <div className="workspace-page-intro">
        <div>
          <span className="workspace-eyebrow">Votre activité</span>
          <h2>Bonjour, bienvenue.</h2>
          <p>Retrouvez les rendez-vous et les arrivées du jour en un coup d’œil.</p>
        </div>
        <Link className="workspace-primary-button" to="/admin/appointments">
          <CalendarCheck2 size={17} /> Tous les rendez-vous
        </Link>
      </div>

      {error && <Alert tone="error">{error}</Alert>}
      {loading ? (
        <div className="workspace-loading" role="status"><span className="workspace-spinner" /> Chargement du tableau de bord...</div>
      ) : dashboard && (
        <>
          <section className="workspace-stats" aria-label="Indicateurs du jour">
            <StatCard label="Rendez-vous aujourd’hui" value={dashboard.stats.appointments_today} description="Total planifié" icon={CalendarCheck2} />
            <StatCard label="Confirmés" value={dashboard.stats.confirmed_today} description="Rendez-vous à venir ou arrivés" icon={CheckCircle2} />
            <StatCard label="Terminés" value={dashboard.stats.completed_today} description="Consultations achevées" icon={Clock3} />
            <StatCard label="Annulés" value={dashboard.stats.cancelled_today} description="Annulations du jour" icon={CalendarX2} />
            <StatCard label="Patients" value={dashboard.stats.total_patients} description="Dans votre répertoire" icon={UsersRound} />
            {user?.role === 'admin' && <StatCard label="Dentistes" value={dashboard.stats.total_dentists} description="Comptes actifs" icon={UserRound} />}
          </section>

          <div className="workspace-dashboard-grid">
            <section className="workspace-panel">
              <div className="workspace-panel-heading">
                <div><span className="workspace-eyebrow">Aujourd’hui</span><h3>Planning du jour</h3></div>
                <Link className="workspace-text-link" to="/admin/appointments">Voir tout <span aria-hidden="true">→</span></Link>
              </div>
              <AppointmentTable appointments={dashboard.today_appointments} />
            </section>
            <WaitingRoomPanel role={user?.role} onConsultationChanged={() => setRevision((value) => value + 1)} />
          </div>
          <ActivityOverview date={dashboard.date} week={dashboard.week_activity} stats={dashboard.stats} />
          <div className="workspace-dashboard-grid">
            <section className="workspace-panel">
              <div className="workspace-panel-heading"><h3>Prochains rendez-vous</h3></div>
              <AppointmentTable appointments={dashboard.upcoming_appointments} showDate />
            </section>
            <section className="workspace-panel">
              <div className="workspace-panel-heading">
                <h3>Derniers patients</h3>
                <Link className="workspace-text-link" to="/admin/patients">Répertoire</Link>
              </div>
              {dashboard.recent_patients.length ? (
                <ul className="workspace-recent-patients">
                  {dashboard.recent_patients.map((patient) => (
                    <li key={patient.id} className="workspace-patient">
                      <span className="workspace-avatar"><UserRound size={15} aria-hidden="true" /></span>
                      <strong>{patient.first_name} {patient.last_name}</strong>
                      <time dateTime={patient.created_at}>{formatCasablancaDate(patient.created_at)}</time>
                    </li>
                  ))}
                </ul>
              ) : <div className="workspace-empty-inline">Aucun patient enregistré.</div>}
            </section>
          </div>
        </>
      )}
      {!loading && !dashboard && <WaitingRoomPanel role={user?.role} onConsultationChanged={() => setRevision((value) => value + 1)} />}
    </div>
  )
}
