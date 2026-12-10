import { Fragment } from 'react'
import { formatCasablancaDate, formatCasablancaTime, getCasablancaDateKey } from '../../utils/dateHelpers'
import { appointmentStatus, statusLabel, statusTone } from '../../utils/statusHelpers'

export default function ScheduleGrid({ appointments = [], days = [] }) {
  const times = [...new Set(appointments.map((item) => formatCasablancaTime(item.start_at)))].sort()

  if (times.length === 0) {
    return <div className="workspace-empty">Aucun rendez-vous sur cette période.</div>
  }

  return (
    <div className="workspace-schedule-scroll">
      <div className="workspace-schedule" style={{ '--schedule-days': days.length }}>
        <div className="workspace-schedule-head workspace-schedule-time">Heure</div>
        {days.map((day) => (
          <div className="workspace-schedule-head" key={day.date}>
            <span>{day.label}</span>
            <strong>{formatCasablancaDate(day.date)}</strong>
          </div>
        ))}
      {times.map((time) => (
        <Fragment key={time}>
          <div className="workspace-schedule-time" key={`time-${time}`}>{time}</div>
          {days.map((day) => (
            <div className="workspace-schedule-cell" key={`${day.date}-${time}`}>
              {appointments
                .filter((item) => (
                  getCasablancaDateKey(new Date(item.start_at)) === day.date
                  && formatCasablancaTime(item.start_at) === time
                ))
                .map((item) => {
                  const status = appointmentStatus(item)
                  return (
                    <article className={`workspace-appointment-block workspace-appointment-block--${statusTone(status)}`} key={item.id}>
                      <strong>{item.patient?.first_name} {item.patient?.last_name}</strong>
                      <span>{item.service?.name || 'Rendez-vous'}</span>
                      <small>{statusLabel(status)}</small>
                    </article>
                  )
                })}
            </div>
          ))}
        </Fragment>
      ))}
      </div>
    </div>
  )
}
