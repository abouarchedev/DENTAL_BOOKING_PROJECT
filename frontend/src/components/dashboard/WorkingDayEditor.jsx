import { useRef, useState } from 'react'
import { Plus, X } from 'lucide-react'
import Alert from '../common/Alert'
import { adminService } from '../../services/adminService'
import { getAdminError } from '../../utils/adminData'
import { timeWithSeconds } from '../../utils/dateHelpers'

export default function WorkingDayEditor({ day, label, schedule, onSaved, onClose }) {
  const [closed, setClosed] = useState(schedule?.is_closed ?? true)
  const [breaks, setBreaks] = useState(() => (schedule?.breaks ?? []).map((item, index) => ({ ...item, key: index })))
  const nextBreak = useRef(breaks.length)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    const values = new FormData(event.currentTarget)
    setSaving(true)
    setError('')
    try {
      const { data } = await adminService.saveWorkingHours({
        day_of_week: day,
        is_closed: closed,
        start_time: closed ? null : timeWithSeconds(values.get('start_time')),
        end_time: closed ? null : timeWithSeconds(values.get('end_time')),
        breaks: closed ? [] : breaks.map(({ start_time, end_time }) => ({
          start_time: timeWithSeconds(start_time),
          end_time: timeWithSeconds(end_time),
        })),
      })
      onSaved(data)
    } catch (requestError) {
      setError(getAdminError(requestError, 'Impossible d’enregistrer les horaires.'))
    } finally {
      setSaving(false)
    }
  }

  function editBreak(key, field, value) {
    setBreaks((list) => list.map((item) => item.key === key ? { ...item, [field]: value } : item))
  }

  return (
    <form className="workspace-reschedule" onSubmit={submit} aria-label={`Horaires du ${label.toLowerCase()}`}>
      <fieldset className="settings-fields" disabled={saving}>
        <label className="settings-checkbox"><input type="checkbox" checked={closed} onChange={(event) => setClosed(event.target.checked)} /> Jour fermé</label>
        <div hidden={closed} className="settings-when-open">
          <div className="settings-columns">
            <label className="field">Ouverture<input name="start_time" type="time" step={1} defaultValue={schedule?.start_time ?? '09:00'} disabled={closed} required /></label>
            <label className="field">Fermeture<input name="end_time" type="time" step={1} defaultValue={schedule?.end_time ?? '17:00'} disabled={closed} required /></label>
          </div>
          <div className="settings-break-heading">
            <strong>Pauses</strong>
            <button className="btn btn-secondary" type="button" disabled={closed} onClick={() => {
              const key = nextBreak.current++
              setBreaks((list) => [...list, { key, start_time: '', end_time: '' }])
            }}><Plus size={15} aria-hidden="true" /> Ajouter une pause</button>
          </div>
          {breaks.map((item, index) => (
            <div className="settings-break" key={item.key}>
              <label className="field">Début pause {index + 1}<input type="time" step={1} value={item.start_time} disabled={closed} required onChange={(event) => editBreak(item.key, 'start_time', event.target.value)} /></label>
              <label className="field">Fin pause {index + 1}<input type="time" step={1} value={item.end_time} disabled={closed} required onChange={(event) => editBreak(item.key, 'end_time', event.target.value)} /></label>
              <button className="workspace-icon-button workspace-cancel" type="button" aria-label={`Retirer la pause ${index + 1}`} onClick={() => setBreaks((list) => list.filter((entry) => entry.key !== item.key))}>
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </fieldset>
      {error && <Alert tone="error">{error}</Alert>}
      <div className="manual-booking-actions">
        <button type="button" className="btn btn-secondary" disabled={saving} onClick={onClose}>Fermer</button>
        <button type="submit" className="workspace-primary-button" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer la journée'}</button>
      </div>
    </form>
  )
}
