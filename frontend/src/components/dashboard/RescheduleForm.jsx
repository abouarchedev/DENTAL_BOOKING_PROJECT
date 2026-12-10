import { useEffect, useRef, useState } from 'react'
import Alert from '../common/Alert'
import TimeSlotGrid from '../booking/TimeSlotGrid'
import { adminService } from '../../services/adminService'
import { getAdminError } from '../../utils/adminData'
import { formatCasablancaDate, formatCasablancaTime, getCasablancaDateKey } from '../../utils/dateHelpers'

export default function RescheduleForm({ appointment, preferredStart, onSubmit, onClose }) {
  const today = getCasablancaDateKey()
  const preferredDate = getCasablancaDateKey(new Date(preferredStart || appointment.start_at))
  const [date, setDate] = useState(preferredDate >= today ? preferredDate : today)
  const [request, setRequest] = useState(null)
  const [retry, setRetry] = useState(0)
  const [selected, setSelected] = useState(null)
  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const dateInput = useRef(null)
  const dateValid = date >= today
  const key = `${appointment.id}:${date}:${retry}`

  useEffect(() => dateInput.current?.focus(), [])

  useEffect(() => {
    if (!dateValid) return undefined
    const controller = new AbortController()
    adminService.rescheduleSlots(appointment.id, date, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setRequest({ key, slots: data.slots })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setRequest({ key, error: getAdminError(error, 'Impossible de charger les créneaux.') })
      })
    return () => controller.abort()
  }, [appointment.id, date, dateValid, key])

  const current = request?.key === key ? request : null
  const loading = dateValid && !current
  const slots = current?.slots ?? []
  const preferredSlot = slots.find((slot) => Date.parse(slot.start_at) === Date.parse(preferredStart))
  const slot = slots.find((item) => item.start_at === selected)

  function refresh() {
    setSelected(null)
    setRetry((attempt) => attempt + 1)
  }

  async function submit(event) {
    event.preventDefault()
    if (!slot || !dateValid || saving) return
    setSaving(true)
    setSubmitError('')
    try {
      await onSubmit(slot.start_at)
    } catch (error) {
      setSubmitError(getAdminError(error, 'Impossible de déplacer le rendez-vous.'))
      if (error.response?.status === 409) refresh()
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="workspace-reschedule" onSubmit={submit} aria-label="Déplacer le rendez-vous">
      <fieldset className="manual-booking-fields" disabled={saving}>
        <label className="field">Nouvelle date
          <input ref={dateInput} type="date" required min={today} value={date} onChange={(event) => {
            setDate(event.target.value)
            setSelected(null)
            setSubmitError('')
          }} />
        </label>
        {date && !dateValid && <Alert tone="error">Choisissez une date à partir d’aujourd’hui.</Alert>}
        {loading && <p role="status">Chargement des créneaux…</p>}
        {current?.error && <Alert tone="error">{current.error} <button type="button" className="btn btn-secondary" onClick={refresh}>Réessayer</button></Alert>}
        {dateValid && current?.slots && <TimeSlotGrid slots={slots} selected={slot} onSelect={(item) => setSelected(item.start_at)} />}
        {preferredStart && preferredDate === date && current?.slots && (
          preferredSlot
            ? <button className="btn btn-secondary" type="button" onClick={() => setSelected(preferredSlot.start_at)}>Choisir l’heure demandée · {formatCasablancaTime(preferredStart)}</button>
            : <p>Le créneau demandé le {formatCasablancaDate(preferredStart)} à {formatCasablancaTime(preferredStart)} n’est pas disponible.</p>
        )}
      </fieldset>
      {submitError && <Alert tone="error">{submitError}</Alert>}
      <div className="manual-booking-actions">
        <button className="btn btn-secondary" type="button" disabled={saving} onClick={onClose}>Retour</button>
        <button className="workspace-primary-button" type="submit" disabled={!slot || saving}>
          {saving ? 'Enregistrement…' : (slot ? `Confirmer à ${formatCasablancaTime(slot.start_at)}` : 'Confirmer le déplacement')}
        </button>
      </div>
    </form>
  )
}
