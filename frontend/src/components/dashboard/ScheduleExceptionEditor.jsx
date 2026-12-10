import { useState } from 'react'
import Alert from '../common/Alert'
import { adminService } from '../../services/adminService'
import { getAdminError } from '../../utils/adminData'
import { getCasablancaDateKey, timeWithSeconds } from '../../utils/dateHelpers'

export default function ScheduleExceptionEditor({ exception, onSaved, onClose }) {
  const [closed, setClosed] = useState(exception?.is_closed ?? true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    const values = new FormData(event.currentTarget)
    setSaving(true)
    setError('')
    try {
      const { data } = await adminService.saveException(exception?.id, {
        exception_date: values.get('date'),
        reason: values.get('reason').trim() || null,
        is_closed: closed,
        start_time: closed ? null : timeWithSeconds(values.get('start_time')),
        end_time: closed ? null : timeWithSeconds(values.get('end_time')),
      })
      onSaved(data)
    } catch (requestError) {
      setError(getAdminError(requestError, 'Impossible d’enregistrer cette exception.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="workspace-reschedule" onSubmit={submit} aria-labelledby="exception-editor-title">
      <h4 id="exception-editor-title">{exception ? 'Modifier l’exception' : 'Nouvelle exception'}</h4>
      <fieldset className="settings-fields" disabled={saving}>
        <div className="settings-columns">
          <label className="field">Date<input name="date" type="date" required defaultValue={exception?.exception_date.slice(0, 10) ?? getCasablancaDateKey()} /></label>
          <label className="field">Motif (facultatif)<input name="reason" maxLength={255} defaultValue={exception?.reason} /></label>
        </div>
        <label className="settings-checkbox"><input type="checkbox" checked={closed} onChange={(event) => setClosed(event.target.checked)} /> Cabinet fermé ce jour</label>
        <div hidden={closed}>
          <div className="settings-columns">
            <label className="field">Ouverture exceptionnelle<input name="start_time" type="time" step={1} defaultValue={exception?.start_time ?? '09:00'} disabled={closed} required /></label>
            <label className="field">Fermeture exceptionnelle<input name="end_time" type="time" step={1} defaultValue={exception?.end_time ?? '17:00'} disabled={closed} required /></label>
          </div>
        </div>
      </fieldset>
      {error && <Alert tone="error">{error}</Alert>}
      <div className="manual-booking-actions">
        <button type="button" className="btn btn-secondary" disabled={saving} onClick={onClose}>Fermer</button>
        <button type="submit" className="workspace-primary-button" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer l’exception'}</button>
      </div>
    </form>
  )
}
