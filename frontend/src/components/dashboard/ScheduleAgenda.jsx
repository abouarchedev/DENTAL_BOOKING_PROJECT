import Badge from '../common/Badge'
import { formatCasablancaDate, formatCasablancaTime } from '../../utils/dateHelpers'
import { appointmentStatus, statusLabel, statusTone } from '../../utils/statusHelpers'

const weekday = new Intl.DateTimeFormat('fr-MA', { timeZone: 'Africa/Casablanca', weekday: 'long' })

export default function ScheduleAgenda({ days, mobileOnly }) {
  return (
    <div className={mobileOnly ? 'workspace-planning-agenda workspace-planning-agenda-mobile' : 'workspace-planning-agenda'}>
      {days.filter((day) => day.appointments.length > 0).map((day) => (
        <section className="workspace-agenda-day" key={day.date}>
          <h3>{weekday.format(new Date(`${day.date}T12:00:00Z`))} <time dateTime={day.date}>{formatCasablancaDate(day.date)}</time></h3>
          <ul>
            {day.appointments.map((item) => {
              const status = appointmentStatus(item)
              const name = [item.patient?.first_name, item.patient?.last_name].filter(Boolean).join(' ')
              return (
                <li key={item.id}>
                  <time dateTime={item.start_at}>{formatCasablancaTime(item.start_at)}</time>
                  <div className="workspace-agenda-patient">
                    <strong>{name || 'Patient'}</strong>
                    <span>{item.service?.name || 'Rendez-vous'}</span>
                  </div>
                  <Badge tone={`workspace-status workspace-status--${statusTone(status)}`}>{statusLabel(status)}</Badge>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
