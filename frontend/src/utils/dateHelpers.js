const timeZone = 'Africa/Casablanca'

export function timeWithSeconds(value) {
  return value.length === 5 ? `${value}:00` : value
}

const casablancaDateFormatter = new Intl.DateTimeFormat('fr-MA', {
  timeZone,
  dateStyle: 'medium',
})

const casablancaTimeFormatter = new Intl.DateTimeFormat('fr-MA', {
  timeZone,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function getCasablancaDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return `${values.year}-${values.month}-${values.day}`
}

export function formatCasablancaDate(date) {
  const value = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? new Date(`${date}T12:00:00Z`)
    : new Date(date)
  return casablancaDateFormatter.format(value)
}

export function formatCasablancaTime(date) {
  return casablancaTimeFormatter.format(new Date(date))
}

export function getCasablancaHour(date) {
  const hour = casablancaTimeFormatter.formatToParts(new Date(date))
    .find(({ type }) => type === 'hour')?.value
  return Number(hour)
}
