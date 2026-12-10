import { useEffect, useState } from 'react'
import { CalendarPlus, Search, UserRound } from 'lucide-react'
import Alert from '../common/Alert'
import TimeSlotGrid from '../booking/TimeSlotGrid'
import useAvailableSlots from '../../hooks/useAvailableSlots'
import { adminService } from '../../services/adminService'
import { bookingService } from '../../services/bookingService'
import { getAdminError, getRecords } from '../../utils/adminData'
import { formatCasablancaTime, getCasablancaDateKey } from '../../utils/dateHelpers'

export default function ManualBookingForm({ onClose, onCreated }) {
  const [phone, setPhone] = useState('')
  const [matches, setMatches] = useState(null)
  const [patient, setPatient] = useState(null)
  const [addingPatient, setAddingPatient] = useState(false)
  const [patientBusy, setPatientBusy] = useState(false)
  const [patientError, setPatientError] = useState('')
  const [services, setServices] = useState(null)
  const [serviceError, setServiceError] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [date, setDate] = useState('')
  const [slot, setSlot] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const today = getCasablancaDateKey()
  const dateValid = date >= today
  const { slots, loading, error: slotsError, refresh } = useAvailableSlots(serviceId, dateValid ? date : '')

  useEffect(() => {
    let active = true
    bookingService.services()
      .then((response) => { if (active) setServices(getRecords(response)) })
      .catch((requestError) => {
        if (active) setServiceError(getAdminError(requestError, 'Impossible de charger les soins.'))
      })
    return () => { active = false }
  }, [])

  async function findPatient(event) {
    event.preventDefault()
    if (patientBusy) return
    setPatientBusy(true)
    setPatientError('')
    setPatient(null)
    setMatches(null)
    setAddingPatient(false)
    try {
      const response = await adminService.patients({ phone: phone.trim() })
      setMatches(getRecords(response))
    } catch (requestError) {
      setPatientError(getAdminError(requestError, 'La recherche a échoué.'))
    } finally {
      setPatientBusy(false)
    }
  }

  async function addPatient(event) {
    event.preventDefault()
    if (patientBusy) return
    const data = Object.fromEntries(new FormData(event.currentTarget))
    setPatientBusy(true)
    setPatientError('')
    try {
      const response = await adminService.createPatient({ ...data, phone: phone.trim() })
      setMatches([response.data])
      setPatient(response.data)
      setAddingPatient(false)
    } catch (requestError) {
      setPatientError(getAdminError(requestError, 'Impossible de créer la fiche patient.'))
    } finally {
      setPatientBusy(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (saving || !patient || !slot || !dateValid || !slots.some((item) => item.start_at === slot.start_at)) return
    const notes = new FormData(event.currentTarget).get('notes').trim()
    setSaving(true)
    setError('')
    try {
      const response = await adminService.createAppointment({
        patient_id: patient.id,
        service_id: Number(serviceId),
        start_at: slot.start_at,
        notes: notes || null,
      })
      onCreated(response.data)
    } catch (requestError) {
      setError(getAdminError(requestError, 'Impossible de confirmer le rendez-vous.'))
      if (requestError.response?.status === 409) {
        setSlot(null)
        refresh()
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="workspace-panel manual-booking" aria-labelledby="manual-booking-title">
      <header className="manual-booking-header">
        <span className="manual-booking-icon"><CalendarPlus size={22} aria-hidden="true" /></span>
        <div>
          <h3 id="manual-booking-title">Nouveau rendez-vous</h3>
          <p>Recherchez un patient par téléphone puis choisissez un créneau.</p>
        </div>
      </header>
      <div className="manual-booking-body">
        <section aria-labelledby="manual-patient-heading">
          <h4 id="manual-patient-heading"><UserRound size={17} aria-hidden="true" /> Patient</h4>
          <form className="manual-booking-search" onSubmit={findPatient}>
            <label className="field">
              Téléphone du patient
              <input type="tel" autoComplete="tel" required value={phone} disabled={patientBusy || saving} onChange={(event) => {
                setPhone(event.target.value)
                setMatches(null)
                setPatient(null)
                setPatientError('')
                setAddingPatient(false)
              }} />
            </label>
            <button className="btn btn-secondary" type="submit" disabled={patientBusy || saving}>
              <Search size={16} aria-hidden="true" /> Rechercher
            </button>
          </form>
          {patientError && <Alert tone="error">{patientError}</Alert>}
          {matches?.length > 0 && (
            <label className="field">
              Fiche patient
              <select value={patient?.id ?? ''} disabled={saving} onChange={(event) => setPatient(matches.find((item) => String(item.id) === event.target.value) ?? null)}>
                <option value="">Sélectionner un patient</option>
                {matches.map((item) => <option key={item.id} value={item.id}>{item.first_name} {item.last_name} · #{item.id}</option>)}
              </select>
            </label>
          )}
          {matches?.length === 0 && !addingPatient && (
            <div className="manual-booking-empty">
              <p>Aucune fiche pour ce numéro.</p>
              <button className="btn btn-secondary" type="button" onClick={() => setAddingPatient(true)}>Créer la fiche patient</button>
            </div>
          )}
          {addingPatient && (
            <form className="manual-booking-patient-form" onSubmit={addPatient}>
              <label className="field">Prénom<input name="first_name" autoComplete="given-name" maxLength={100} required /></label>
              <label className="field">Nom<input name="last_name" autoComplete="family-name" maxLength={100} required /></label>
              <button className="btn btn-secondary" disabled={patientBusy} type="submit">Enregistrer le patient</button>
            </form>
          )}
        </section>
        <form onSubmit={submit} aria-labelledby="manual-slot-heading">
          <h4 id="manual-slot-heading">Soin et créneau</h4>
          <fieldset className="manual-booking-fields" disabled={saving}>
            <label className="field">
              Soin
              <select required value={serviceId} disabled={!services?.length} onChange={(event) => { setServiceId(event.target.value); setSlot(null); setError('') }}>
                <option value="">{services?.length ? 'Sélectionner un soin' : (services || serviceError ? 'Aucun soin disponible' : 'Chargement…')}</option>
                {services?.map((service) => <option key={service.id} value={service.id}>{service.name} · {service.duration_minutes} min</option>)}
              </select>
            </label>
            <label className="field">
              Date du rendez-vous
              <input type="date" min={today} required value={date} onChange={(event) => { setDate(event.target.value); setSlot(null); setError('') }} />
            </label>
            {serviceError && <Alert tone="error">{serviceError}</Alert>}
            {date && !dateValid && <Alert tone="error">Choisissez une date à partir d’aujourd’hui.</Alert>}
            {loading && <p role="status">Recherche des créneaux disponibles…</p>}
            {slotsError && <Alert tone="error">{slotsError} <button type="button" onClick={refresh}>Réessayer</button></Alert>}
            {serviceId && dateValid && !loading && !slotsError && <TimeSlotGrid slots={slots} selected={slot} onSelect={setSlot} />}
            <label className="field manual-booking-notes">Note (facultative)<textarea name="notes" rows={2} maxLength={2000} /></label>
          </fieldset>
          {error && <Alert tone="error">{error}</Alert>}
          <footer className="manual-booking-actions">
            <button className="btn btn-secondary" type="button" disabled={saving || patientBusy} onClick={onClose}>Fermer</button>
            <button className="workspace-primary-button" type="submit" disabled={saving || patientBusy || !patient || !slot || !dateValid || loading}>
              {saving ? 'Confirmation…' : (slot ? `Confirmer à ${formatCasablancaTime(slot.start_at)}` : 'Confirmer le rendez-vous')}
            </button>
          </footer>
        </form>
      </div>
    </section>
  )
}
