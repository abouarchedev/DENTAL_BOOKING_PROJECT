import { useEffect, useRef, useState } from 'react'
import * as AlertDialog from '@radix-ui/react-alert-dialog'
import Alert from '../common/Alert'
import { adminService } from '../../services/adminService'
import { getAdminError } from '../../utils/adminData'

export default function ServiceEditor({ service, onSaved, onRemoved, onClose }) {
  const [pending, setPending] = useState('')
  const titleRef = useRef(null)
  const [error, setError] = useState('')

  useEffect(() => { titleRef.current?.focus() }, [])

  async function submit(event) {
    event.preventDefault()
    if (pending) return
    const values = new FormData(event.currentTarget)
    setPending('save')
    setError('')
    try {
      const { data } = await adminService.saveService(service?.id, {
        name: values.get('name').trim(),
        category: values.get('category').trim() || null,
        description: values.get('description').trim() || null,
        duration_minutes: Number(values.get('duration_minutes')),
        price: Number(values.get('price')),
        is_active: values.has('is_active'),
      })
      onSaved(data)
    } catch (requestError) {
      setError(getAdminError(requestError, 'Impossible d’enregistrer le soin.'))
    } finally {
      setPending('')
    }
  }

  async function remove() {
    if (pending) return
    setPending('remove')
    setError('')
    try {
      await adminService.removeService(service.id)
      onRemoved(service.id)
    } catch (requestError) {
      setError(getAdminError(requestError, 'Impossible de retirer le soin.'))
    } finally {
      setPending('')
    }
  }

  return (
    <form className="workspace-panel workspace-request-card" aria-labelledby="service-editor-title" onSubmit={submit}>
      <h3 id="service-editor-title" ref={titleRef} tabIndex={-1}>{service ? 'Modifier le soin' : 'Nouveau soin'}</h3>
      <fieldset className="settings-fields" disabled={Boolean(pending)}>
        <label className="field">Nom du soin<input name="name" defaultValue={service?.name} required maxLength={255} /></label>
        <label className="field">Catégorie<input name="category" defaultValue={service?.category} maxLength={100} /></label>
        <label className="field">Description<textarea name="description" rows={3} defaultValue={service?.description} /></label>
        <div className="settings-columns">
          <label className="field">Durée (min)<input name="duration_minutes" type="number" min={1} max={65535} step={1} required defaultValue={service?.duration_minutes ?? 30} /></label>
          <label className="field">Prix (MAD)<input name="price" type="number" min={0} max={99999999.99} step=".01" required defaultValue={service?.price} /></label>
        </div>
        <label className="settings-checkbox"><input type="checkbox" name="is_active" defaultChecked={service?.is_active ?? true} /> Disponible à la réservation</label>
      </fieldset>
      {error && <Alert tone="error">{error}</Alert>}
      <div className="manual-booking-actions">
        {service?.is_active && (
          <AlertDialog.Root>
            <AlertDialog.Trigger asChild>
              <button className="btn workspace-service-remove" type="button" aria-label={`Retirer ${service.name}`} disabled={Boolean(pending)}>Retirer</button>
            </AlertDialog.Trigger>
            <AlertDialog.Portal>
              <AlertDialog.Overlay className="workspace-dialog-overlay" />
              <AlertDialog.Content className="workspace-dialog">
                <AlertDialog.Title>Retirer ce soin ?</AlertDialog.Title>
                <AlertDialog.Description>
                  « {service.name} » sera retiré des réservations en ligne. Les rendez-vous existants seront conservés. Vous pourrez réactiver le soin depuis Modifier.
                </AlertDialog.Description>
                <div className="workspace-dialog-actions">
                  <AlertDialog.Cancel type="button" className="btn btn-secondary">Garder le soin</AlertDialog.Cancel>
                  <AlertDialog.Action type="button" className="btn workspace-danger-button" onClick={remove}>Retirer le soin</AlertDialog.Action>
                </div>
              </AlertDialog.Content>
            </AlertDialog.Portal>
          </AlertDialog.Root>
        )}
        <button className="btn btn-secondary" type="button" disabled={Boolean(pending)} onClick={onClose}>Fermer</button>
        <button className="workspace-primary-button" type="submit" disabled={Boolean(pending)}>{pending === 'save' ? 'Enregistrement…' : 'Enregistrer le soin'}</button>
      </div>
    </form>
  )
}
