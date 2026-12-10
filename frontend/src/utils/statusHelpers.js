const labels = {
  confirmed: 'Confirmé',
  checked_in: 'Arrivé',
  in_consultation: 'En consultation',
  cancelled: 'Annulé',
  completed: 'Terminé',
  no_show: 'Absent',
}

export function statusLabel(status) {
  return labels[status] || status
}

export function appointmentStatus(appointment) {
  if (appointment.status !== 'confirmed') return appointment.status
  if (appointment.consultation_started_at) return 'in_consultation'
  return appointment.checked_in_at ? 'checked_in' : appointment.status
}

export function statusTone(status) {
  if (status === 'cancelled') return 'cancelled'
  if (status === 'completed') return 'completed'
  if (status === 'no_show') return 'no-show'
  if (status === 'checked_in') return 'arrived'
  if (status === 'in_consultation') return 'in-consultation'
  return 'confirmed'
}
