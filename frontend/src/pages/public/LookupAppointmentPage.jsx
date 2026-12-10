import { useState } from 'react'
import { AnimatePresence, domAnimation, LazyMotion, m } from 'framer-motion'
import { AlertCircle, LoaderCircle, Search, X } from 'lucide-react'
import Alert from '../../components/common/Alert'
import AppointmentTicket from '../../components/booking/AppointmentTicket'
import { bookingService } from '../../services/bookingService'
import styles from './LookupAppointmentPage.module.css'

function getErrorMessage(error) {
  if (error.response?.status === 409) {
    return error.conflictMessage || error.response.data?.message || 'Une demande est déjà en cours pour ce rendez-vous.'
  }
  const validationMessage = Object.values(error.response?.data?.errors || {}).flat()[0]
  return validationMessage || error.response?.data?.message || 'Une erreur est survenue. Veuillez réessayer.'
}

export default function LookupAppointmentPage() {
  const [credentials, setCredentials] = useState({ reference: '', phone: '' })
  const [appointment, setAppointment] = useState(null)
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [requestType, setRequestType] = useState('')
  const [reason, setReason] = useState('')
  const [sendingRequest, setSendingRequest] = useState(false)
  const [requestError, setRequestError] = useState('')
  const [requestSuccess, setRequestSuccess] = useState('')

  const updateCredentials = (event) => {
    const { name, value } = event.target
    setCredentials((current) => ({ ...current, [name]: value }))
  }

  const findAppointment = async (event) => {
    event.preventDefault()
    setSearching(true)
    setSearchError('')
    setAppointment(null)
    setRequestSuccess('')
    setRequestError('')

    try {
      const response = await bookingService.lookup({
        reference: credentials.reference.trim(),
        phone: credentials.phone.trim(),
      })
      setAppointment(response.data)
    } catch (error) {
      setSearchError(getErrorMessage(error))
    } finally {
      setSearching(false)
    }
  }

  const submitChangeRequest = async (event) => {
    event.preventDefault()
    if (!appointment) return

    setSendingRequest(true)
    setRequestError('')
    const payload = {
      reference: appointment.reference,
      phone: credentials.phone.trim(),
      ...(reason.trim() ? { reason: reason.trim() } : {}),
    }

    try {
      if (requestType === 'cancellation') {
        await bookingService.cancellationRequest(payload)
        setRequestSuccess('Votre demande d’annulation a été envoyée au cabinet. Le rendez-vous reste confirmé jusqu’à son traitement.')
      } else {
        await bookingService.rescheduleRequest(payload)
        setRequestSuccess('Votre demande de changement a été envoyée au cabinet. L’équipe vous contactera pour convenir d’un nouveau créneau.')
      }
      setRequestType('')
      setReason('')
    } catch (error) {
      setRequestError(getErrorMessage(error))
    } finally {
      setSendingRequest(false)
    }
  }

  const closeRequest = () => {
    if (sendingRequest) return
    setRequestType('')
    setReason('')
    setRequestError('')
  }

  return (
    <main className={styles.page}>
      <div className={styles.layout}>
        <section className={styles.intro}>
          <span className={styles.eyebrow}>Votre espace rendez-vous</span>
          <h1>Retrouvez votre rendez-vous.</h1>
          <p>Renseignez la référence reçue lors de votre réservation et le numéro de téléphone associé.</p>

          <form className={styles.searchCard} onSubmit={findAppointment}>
            <label className={styles.field}>
              Référence de réservation
              <input
                autoComplete="off"
                name="reference"
                required
                minLength={32}
                maxLength={32}
                value={credentials.reference}
                onChange={updateCredentials}
                placeholder="Votre référence à 32 caractères"
              />
            </label>
            <label className={styles.field}>
              Numéro de téléphone
              <input
                autoComplete="tel"
                name="phone"
                type="tel"
                required
                value={credentials.phone}
                onChange={updateCredentials}
                placeholder="+212 6 00 00 00 00"
              />
            </label>
            {searchError && <Alert tone="error">{searchError}</Alert>}
            <button className={`btn btn-primary ${styles.searchButton}`} type="submit" disabled={searching}>
              {searching ? <><LoaderCircle className={styles.spinner} size={16} /> Recherche...</> : <><Search size={16} /> Rechercher mon rendez-vous</>}
            </button>
            <span className={styles.privacy}><AlertCircle size={14} /> Vos informations sont vérifiées de façon sécurisée.</span>
          </form>

          {requestSuccess && <Alert tone="success">{requestSuccess}</Alert>}
          {appointment && (
            <div className={styles.result}>
              <AppointmentTicket
                appointment={appointment}
                onCancelRequest={() => { setRequestType('cancellation'); setRequestError('') }}
                onRescheduleRequest={() => { setRequestType('reschedule'); setRequestError('') }}
              />
            </div>
          )}
        </section>

        <aside className={styles.helpCard}>
          <span className={styles.helpIcon}><Search size={19} /></span>
          <h2>Un coup de main ?</h2>
          <p>Votre référence unique se trouve dans le récapitulatif affiché après confirmation de la réservation.</p>
          <div className={styles.helpDivider} />
          <strong>Vous souhaitez modifier votre rendez-vous ?</strong>
          <span>Retrouvez-le ci-contre pour envoyer une demande au cabinet. Elle sera traitée par l’équipe.</span>
        </aside>
      </div>

      <LazyMotion features={domAnimation}>
      <AnimatePresence>
        {requestType && (
          <m.div
            className={styles.modalBackdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => { if (event.target === event.currentTarget) closeRequest() }}
          >
            <m.section
              className={styles.modal}
              role="dialog"
              aria-modal="true"
              aria-labelledby="change-request-title"
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.2 }}
            >
              <button className={styles.modalClose} type="button" aria-label="Fermer" onClick={closeRequest}>
                <X size={18} />
              </button>
              <span className={styles.eyebrow}>Demande au cabinet</span>
              <h2 id="change-request-title">
                {requestType === 'cancellation' ? 'Demander une annulation' : 'Demander un changement'}
              </h2>
              <p>
                {requestType === 'cancellation'
                  ? 'Votre demande sera transmise à l’équipe. Le rendez-vous reste confirmé jusqu’à ce que la demande soit traitée.'
                  : 'L’équipe vous contactera pour convenir d’une nouvelle date et d’un créneau disponible.'}
              </p>
              <form className={styles.requestForm} onSubmit={submitChangeRequest}>
                <label className={styles.field}>
                  {requestType === 'cancellation' ? 'Motif (facultatif)' : 'Vos préférences (facultatif)'}
                  <textarea
                    rows={3}
                    maxLength={1000}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    placeholder={requestType === 'cancellation' ? 'Ajoutez un message au cabinet...' : 'Indiquez vos jours ou horaires préférés...'}
                  />
                </label>
                {requestError && <Alert tone="error">{requestError}</Alert>}
                <div className={styles.modalActions}>
                  <button className={styles.modalCancel} type="button" disabled={sendingRequest} onClick={closeRequest}>Retour</button>
                  <button className="btn btn-primary" type="submit" disabled={sendingRequest}>
                    {sendingRequest ? <><LoaderCircle className={styles.spinner} size={15} /> Envoi...</> : 'Envoyer la demande'}
                  </button>
                </div>
              </form>
            </m.section>
          </m.div>
        )}
      </AnimatePresence>
      </LazyMotion>
    </main>
  )
}
