import { useEffect, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, List } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import * as ToggleGroup from '@radix-ui/react-toggle-group'
import Alert from '../../components/common/Alert'
import ScheduleGrid from '../../components/dashboard/ScheduleGrid'
import ScheduleAgenda from '../../components/dashboard/ScheduleAgenda'
import { adminService } from '../../services/adminService'
import { getAdminError } from '../../utils/adminData'
import { formatCasablancaDate, getCasablancaDateKey } from '../../utils/dateHelpers'

const weekdayFormatter = new Intl.DateTimeFormat('fr-MA', { timeZone: 'Africa/Casablanca', weekday: 'long' })

function moveDate(date, days) {
  const value = new Date(`${date}T12:00:00Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

function isCalendarDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) return false
  const value = new Date(`${date}T12:00:00Z`)
  return !Number.isNaN(value.getTime()) && value.toISOString().slice(0, 10) === date
}

export default function PlanningPage() {
  const [params, setParams] = useSearchParams()
  const [request, setRequest] = useState(null)
  const [retry, setRetry] = useState(0)
  const today = getCasablancaDateKey()
  const view = params.get('view') === 'day' ? 'day' : 'week'
  const requestedDate = params.get('date')
  const date = isCalendarDate(requestedDate) ? requestedDate : today
  const key = `${view}:${date}:${retry}`

  useEffect(() => {
    const controller = new AbortController()

    adminService.calendar({ date, view }, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setRequest({ key, calendar: data })
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setRequest({ key, error: getAdminError(requestError, 'Impossible de charger le planning.') })
        }
      })

    return () => controller.abort()
  }, [date, view, key])

  const loading = request?.key !== key
  const calendar = loading ? null : request.calendar
  const error = loading ? null : request.error
  const days = calendar?.days.map((day) => ({
    date: day.date,
    label: weekdayFormatter.format(new Date(`${day.date}T12:00:00Z`)),
  })) ?? []
  const appointments = calendar?.days.flatMap((day) => day.appointments) ?? []
  const range = view === 'day'
    ? formatCasablancaDate(date)
    : calendar
      ? `${formatCasablancaDate(calendar.start_date)} – ${formatCasablancaDate(calendar.end_date)}`
      : 'Semaine sélectionnée'

  function goTo(nextDate, nextView = view) {
    if (!isCalendarDate(nextDate) || (nextDate === date && nextView === view)) return
    setParams({ date: nextDate, view: nextView })
  }

  return (
    <div className="workspace-page">
      <div className="workspace-page-intro">
        <div>
          <h2>{view === 'week' ? 'Planning hebdomadaire' : 'Planning du jour'}</h2>
          <p>Les rendez-vous sont affichés à l’heure de Casablanca.</p>
        </div>
      </div>
      <div className="workspace-panel workspace-planning-toolbar">
        <div className="workspace-week-controls" aria-label="Navigation par date">
          <button type="button" aria-label={view === 'week' ? 'Semaine précédente' : 'Jour précédent'} onClick={() => goTo(moveDate(date, view === 'week' ? -7 : -1))}><ChevronLeft size={18} /></button>
          <strong aria-live="polite">{range}</strong>
          <button type="button" aria-label={view === 'week' ? 'Semaine suivante' : 'Jour suivant'} onClick={() => goTo(moveDate(date, view === 'week' ? 7 : 1))}><ChevronRight size={18} /></button>
        </div>
        <div className="workspace-planning-options">
          <button className="workspace-today-button" type="button" onClick={() => goTo(today)}>Aujourd’hui</button>
          <label className="workspace-filter">
            <span className="workspace-visually-hidden">Aller à une date</span>
            <input type="date" value={date} onChange={(event) => goTo(event.target.value)} />
          </label>
          <ToggleGroup.Root type="single" value={view} onValueChange={(nextView) => { if (nextView) goTo(date, nextView) }} className="workspace-view-switch" aria-label="Vue du planning">
            <ToggleGroup.Item className="btn btn-secondary" value="day"><List size={16} aria-hidden="true" /> Jour</ToggleGroup.Item>
            <ToggleGroup.Item className="btn btn-secondary" value="week"><CalendarDays size={16} aria-hidden="true" /> Semaine</ToggleGroup.Item>
          </ToggleGroup.Root>
        </div>
      </div>
      <section className="workspace-panel workspace-schedule-panel" aria-label="Rendez-vous de la période" aria-busy={loading}>
        {loading ? (
          <div className="workspace-loading" role="status"><span className="workspace-spinner" /> Chargement du planning…</div>
        ) : error ? (
          <div className="workspace-planning-feedback">
            <Alert tone="error">{error}</Alert>
            <button className="btn btn-secondary" type="button" onClick={() => setRetry((attempt) => attempt + 1)}>Réessayer</button>
          </div>
        ) : !appointments.length ? (
          <div className="workspace-empty">
            <CalendarDays size={22} aria-hidden="true" />
            Aucun rendez-vous sur cette période.
          </div>
        ) : (
          <>
            {view === 'week' && <div className="workspace-planning-grid"><ScheduleGrid appointments={appointments} days={days} /></div>}
            <ScheduleAgenda days={calendar.days} mobileOnly={view === 'week'} />
          </>
        )}
      </section>
    </div>
  )
}
