import { useState } from 'react'
import api, { getCsrfCookie } from '../../services/api'
import useAvailableSlots from '../../hooks/useAvailableSlots'
import { getCasablancaDateKey } from '../../utils/dateHelpers'
import DatePicker from './DatePicker'
import TimeSlotGrid from './TimeSlotGrid'

export default function PatientChangeForm({ appointment, type, onClose, onSubmitted }) {
  const reschedule = type === 'reschedule'
  const [date, setDate] = useState('')
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const { slots, loading, error } = useAvailableSlots(
    reschedule ? appointment.service.id : null,
    date >= getCasablancaDateKey() ? date : '',
  )
  const slot = slots.find((entry) => entry.start_at === selected)

  async function submit(event) {
    event.preventDefault()
    if (reschedule && !slot) return
    setBusy(true)
    setMessage('')
    try {
      await getCsrfCookie()
      await api.post(`/me/appointments/${appointment.id}/change-requests`, {
        type,
        ...(slot ? { requested_start_at: slot.start_at } : {}),
      })
      onSubmitted()
    } catch (requestError) {
      setMessage(requestError.response?.data?.message || 'Impossible d’envoyer la demande.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="d-grid gap-3" onSubmit={submit}>
      {reschedule ? (
        <>
          <DatePicker value={date} onChange={(value) => { setDate(value); setSelected(null) }} />
          {loading && <p role="status">Chargement des créneaux…</p>}
          {error && <p role="alert">{error}</p>}
          {date && !loading && !error && <TimeSlotGrid slots={slots} selected={slot} onSelect={(entry) => setSelected(entry.start_at)} />}
        </>
      ) : <p>Confirmez votre demande d’annulation. Le cabinet doit encore la traiter.</p>}
      {message && <p role="alert">{message}</p>}
      <div className="d-flex flex-wrap gap-2">
        <button className="btn btn-primary" disabled={busy || (reschedule && !slot)}>
          {busy ? 'Envoi…' : 'Envoyer la demande'}
        </button>
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={onClose}>Retour</button>
      </div>
    </form>
  )
}
