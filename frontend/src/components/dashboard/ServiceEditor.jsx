import { useState } from 'react'
import Alert from '../common/Alert'
import { adminService } from '../../services/adminService'
import { getAdminError } from '../../utils/adminData'

export default function ServiceEditor({ service, onSaved, onClose }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    const values = new FormData(event.currentTarget)
    setSaving(true)
    setError('')
    try {
      const { data } = await adminService.saveService(service?.id, {
        name: values.get('name').trim(),
        description: values.get('description').trim() || null,
        duration_minutes: Number(values.get('duration_minutes')),
        price: Number(values.get('price')),
        is_active: values.has('is_active'),
      })
      onSaved(data)
    } catch (requestError) {
      setError(getAdminError(requestError, 'Impossible d’enregistrer le soin.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="workspace-panel workspace-request-card" aria-labelledby="service-editor-title" onSubmit={submit}>
      <h3 id="service-editor-title">{service ? 'Modifier le soin' : 'Nouveau soin'}</h3>
      <fieldset className="settings-fields" disabled={saving}>
        <label className="field">Nom du soin<input name="name" defaultValue={service?.name} required maxLength={255} /></label>
        <label className="field">Description<textarea name="description" rows={3} defaultValue={service?.description} /></label>
        <div className="settings-columns">
          <label className="field">Durée (min)<input name="duration_minutes" type="number" min={1} max={65535} step={1} required defaultValue={service?.duration_minutes ?? 30} /></label>
          <label className="field">Prix (MAD)<input name="price" type="number" min={0} max={99999999.99} step=".01" required defaultValue={service?.price} /></label>
        </div>
        <label className="settings-checkbox"><input type="checkbox" name="is_active" defaultChecked={service?.is_active ?? true} /> Disponible à la réservation</label>
      </fieldset>
      {error && <Alert tone="error">{error}</Alert>}
      <div className="manual-booking-actions">
        <button className="btn btn-secondary" type="button" disabled={saving} onClick={onClose}>Fermer</button>
        <button className="workspace-primary-button" type="submit" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer le soin'}</button>
      </div>
    </form>
  )
}
