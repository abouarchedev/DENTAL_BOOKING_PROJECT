import { useEffect, useState } from 'react'
import { ArrowRight, CalendarDays } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import useAvailableSlots from '../../hooks/useAvailableSlots'
import { bookingService } from '../../services/bookingService'
import { formatCasablancaTime, getCasablancaDateKey } from '../../utils/dateHelpers'
import { formatServicePrice } from '../../utils/serviceCatalog'
import styles from '../../pages/public/HomePage.module.css'

export default function HomeBookingForm() {
  const navigate = useNavigate()
  const [catalogue, setCatalogue] = useState(null)
  const [catalogueAttempt, setCatalogueAttempt] = useState(0)
  const [serviceId, setServiceId] = useState('')
  const [dentistId, setDentistId] = useState('')
  const [date, setDate] = useState('')
  const [start, setStart] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const today = getCasablancaDateKey()
  const { slots, loading, error: slotsError, refresh } = useAvailableSlots(serviceId, date >= today ? date : '', dentistId)
  const slot = slots.find((item) => item.start_at === start)
  const service = catalogue?.services?.find((item) => String(item.id) === serviceId)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      bookingService.services({ signal: controller.signal }),
      bookingService.dentists({ signal: controller.signal }),
    ])
      .then(([services, dentists]) => {
        if (!Array.isArray(services.data) || !Array.isArray(dentists.data)) throw new Error('Catalogue invalide')
        if (!controller.signal.aborted) setCatalogue({ services: services.data, dentists: dentists.data })
      })
      .catch(() => {
        if (!controller.signal.aborted) setCatalogue({ error: true })
      })
    return () => controller.abort()
  }, [catalogueAttempt])

  async function reserve(event) {
    event.preventDefault()
    if (busy || !slot || !service || !catalogue?.dentists?.length) return
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      const { data: appointment } = await bookingService.create({
        service_id: service.id,
        dentist_id: dentistId ? Number(dentistId) : null,
        start_at: slot.start_at,
        first_name: form.get('first_name').trim(),
        last_name: form.get('last_name').trim(),
        phone: form.get('phone').trim(),
        email: form.get('email').trim() || null,
      })
      if (!appointment?.reference) {
        setError('Vérifiez votre réservation auprès du cabinet avant de réessayer.')
        return
      }
      navigate('/booking-confirmation', { state: { appointment, service } })
    } catch (requestError) {
      const validation = Object.values(requestError.response?.data?.errors ?? {}).flat()[0]
      setError(validation || requestError.response?.data?.message || 'Impossible de confirmer la réservation. Réessayez.')
      if (requestError.response?.status === 409) {
        setStart('')
        refresh()
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <form id="reservation" aria-labelledby="reservation-heading" className={styles.bookingCard} onSubmit={reserve}>
      <h2 id="reservation-heading"><CalendarDays size={25} aria-hidden="true" /> Prendre rendez-vous</h2>
      <fieldset className={styles.bookingFields} disabled={busy}>
        <label>Soin souhaité
          <select id="hero-service" value={serviceId} required onChange={(event) => {
            setServiceId(event.target.value)
            setStart('')
            setError('')
          }}>
            <option value="">{catalogue ? 'Sélectionnez un soin' : 'Chargement des soins…'}</option>
            {catalogue?.services?.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}
          </select>
        </label>
        {service && <p className={styles.bookingPrice}>{service.duration_minutes} min · {formatServicePrice(service.price)}</p>}
        <label>Dentiste
          <select value={dentistId} disabled={!catalogue?.dentists?.length} onChange={(event) => {
            setDentistId(event.target.value)
            setStart('')
            setError('')
          }}>
            <option value="">Premier dentiste disponible</option>
            {catalogue?.dentists?.map((dentist) => <option key={dentist.id} value={dentist.id}>{dentist.name}</option>)}
          </select>
        </label>
        <div className={styles.bookingRow}>
          <label>Date du rendez-vous
            <input type="date" min={today} value={date} required onChange={(event) => {
              setDate(event.target.value)
              setStart('')
              setError('')
            }} />
          </label>
          <label>Heure
            <select value={start} required disabled={!slots.length} onChange={(event) => {
              setStart(event.target.value)
              setError('')
            }}>
              <option value="">{loading ? 'Chargement…' : 'Choisir une heure'}</option>
              {slots.map((item) => <option key={item.start_at} value={item.start_at}>{formatCasablancaTime(item.start_at)}</option>)}
            </select>
          </label>
        </div>
        {catalogue?.error && <p role="alert">La réservation est temporairement indisponible. <button type="button" onClick={() => {
          setCatalogue(null)
          setCatalogueAttempt((attempt) => attempt + 1)
        }}>Réessayer</button></p>}
        {catalogue?.dentists?.length === 0 && <p role="status">Aucun dentiste n’est disponible pour le moment.</p>}
        {slotsError && <p role="alert">{slotsError} <button type="button" onClick={refresh}>Réessayer</button></p>}
        {serviceId && date >= today && !loading && !slotsError && !slots.length && (
          <p role="status">Aucun créneau disponible. Choisissez une autre date.</p>
        )}
        <div className={styles.bookingContact}>
          <div className={styles.bookingRow}>
            <label>Prénom<input name="first_name" autoComplete="given-name" maxLength={100} required /></label>
            <label>Nom<input name="last_name" autoComplete="family-name" maxLength={100} required /></label>
          </div>
          <div className={styles.bookingRow}>
            <label>Téléphone<input type="tel" name="phone" autoComplete="tel" required /></label>
            <label>Email (facultatif)<input type="email" name="email" autoComplete="email" maxLength={255} /></label>
          </div>
        </div>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <button className={styles.primary} disabled={!slot || busy || !catalogue?.dentists?.length}>
        {busy ? 'Confirmation…' : 'Confirmer le rendez-vous'} <ArrowRight size={16} aria-hidden="true" />
      </button>
      <p>Vous avez déjà réservé ? <Link to="/lookup">Retrouver mon rendez-vous</Link></p>
    </form>
  )
}
