import { formatCasablancaDate } from '../../utils/dateHelpers'

const weekday = new Intl.DateTimeFormat('fr-MA', { weekday: 'short', timeZone: 'Africa/Casablanca' })

export default function ActivityOverview({ date, week, stats }) {
  const weekTotal = week.reduce((total, day) => total + day.total, 0)
  const scale = Math.max(1, ...week.map((day) => day.total))
  const statuses = [
    ['Confirmés', stats.confirmed_today, 'confirmed'],
    ['Terminés', stats.completed_today, 'completed'],
    ['Annulés', stats.cancelled_today, 'cancelled'],
    ['Absents', stats.no_show_today, 'no-show'],
  ]

  return (
    <div className="workspace-dashboard-grid">
      <section className="workspace-panel" aria-labelledby="weekly-activity-title">
        <div className="workspace-panel-heading">
          <div>
            <span className="workspace-eyebrow">Semaine en cours</span>
            <h3 id="weekly-activity-title">Rendez-vous par jour</h3>
          </div>
          <strong>{weekTotal} au total</strong>
        </div>
        <ul className="workspace-activity-chart">
          {week.map((day) => (
            <li key={day.date} aria-current={day.date === date ? 'date' : undefined}>
              <strong>{day.total}</strong>
              <div className="workspace-activity-track" aria-hidden="true">
                <span style={{ height: `${day.total / scale * 100}%` }} />
              </div>
              <time dateTime={day.date} title={formatCasablancaDate(day.date)}>
                {weekday.format(new Date(`${day.date}T12:00:00Z`))}
              </time>
            </li>
          ))}
        </ul>
      </section>
      <section className="workspace-panel" aria-labelledby="today-status-title">
        <div className="workspace-panel-heading">
          <div>
            <span className="workspace-eyebrow">{formatCasablancaDate(date)}</span>
            <h3 id="today-status-title">Statuts du jour</h3>
          </div>
        </div>
        <ul className="workspace-activity-status">
          {statuses.map(([label, count, status]) => (
            <li key={status}>
              <span className={`badge workspace-status workspace-status--${status}`}>{label}</span>
              <strong>{count}</strong>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
