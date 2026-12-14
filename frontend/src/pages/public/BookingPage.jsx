import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, domAnimation, LazyMotion, m } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CircleCheck,
  Clock3,
  HeartPulse,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Alert from '../../components/common/Alert'
import BookingSummary from '../../components/booking/BookingSummary'
import DatePicker from '../../components/booking/DatePicker'
import TimeSlotGrid from '../../components/booking/TimeSlotGrid'
import { bookingService } from '../../services/bookingService'
import useAvailableSlots from '../../hooks/useAvailableSlots'
import { getCasablancaDateKey } from '../../utils/dateHelpers'
import { formatServicePrice, groupServices, serviceCategory } from '../../utils/serviceCatalog'
import styles from './BookingPage.module.css'

const steps = ['Soin', 'Date', 'Créneau', 'Vos infos']
const serviceIcons = [HeartPulse, Sparkles, ShieldCheck, Stethoscope]

function normalizeServiceName(value) {
  return value?.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()
}

function getErrorMessage(error) {
  if (error.response?.status === 409) {
    return error.conflictMessage || 'Ce créneau vient d’être réservé. Choisissez-en un autre.'
  }
  const validationMessage = Object.values(error.response?.data?.errors || {}).flat()[0]
  return validationMessage || error.response?.data?.message || error.message || 'La réservation n’a pas pu être envoyée. Veuillez réessayer.'
}

export default function BookingPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const requestedService = searchParams.get('service')
  const [services, setServices] = useState([])
  const [servicesLoading, setServicesLoading] = useState(true)
  const [servicesError, setServicesError] = useState('')
  const [category, setCategory] = useState(null)
  const [selectedServiceId, setSelectedServiceId] = useState('')
  const [date, setDate] = useState('')
  const [dentists, setDentists] = useState([])
  const [dentistId, setDentistId] = useState(() => searchParams.get('dentist') ?? '')
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [step, setStep] = useState(0)
  const [patient, setPatient] = useState({ firstName: '', lastName: '', phone: '', email: '' })
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const bookableDate = date >= getCasablancaDateKey() ? date : ''
  const { slots, loading: slotsLoading, error: slotsError, refresh } = useAvailableSlots(selectedServiceId, bookableDate, dentistId)

  useEffect(() => {
    const controller = new AbortController()
    bookingService.dentists({ signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setDentists(data)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  useEffect(() => {
    let active = true

    bookingService.services()
      .then((response) => {
        if (!Array.isArray(response.data)) {
          throw new Error('La réponse des services est invalide.')
        }
        if (!active) return
        setServices(response.data)
        const requested = response.data.find((service) => (
          String(service.id) === requestedService
          || normalizeServiceName(service.name) === normalizeServiceName(requestedService)
        ))
        if (requested) {
          setSelectedServiceId(String(requested.id))
          setCategory(serviceCategory(requested))
        }
      })
      .catch((error) => {
        if (active) {
          setServicesError(error.response?.data?.message || 'Impossible de charger les soins. Veuillez réessayer.')
        }
      })
      .finally(() => {
        if (active) setServicesLoading(false)
      })

    return () => { active = false }
  }, [requestedService])

  const selectedService = useMemo(
    () => services.find((service) => String(service.id) === selectedServiceId) || null,
    [services, selectedServiceId],
  )
  const serviceGroups = groupServices(services)
  const activeCategory = category ?? serviceGroups[0]?.name ?? ''
  const visibleGroups = serviceGroups.filter((group) => !activeCategory || group.name === activeCategory)

  const canContinue = [
    Boolean(selectedService),
    Boolean(bookableDate && selectedService),
    Boolean(selectedSlot),
    false,
  ][step]

  const updatePatient = (event) => {
    const { name, value } = event.target
    setPatient((current) => ({ ...current, [name]: value }))
  }

  const handleServiceSelect = (serviceId) => {
    setSelectedServiceId(String(serviceId))
    setSelectedSlot(null)
    setSubmitError('')
  }

  const handleDateChange = (nextDate) => {
    setDate(nextDate)
    setSelectedSlot(null)
    setSubmitError('')
  }

  const submitBooking = async (event) => {
    event.preventDefault()
    if (submitting || !selectedService || !selectedSlot) return

    setSubmitting(true)
    setSubmitError('')

    try {
      const response = await bookingService.create({
        service_id: Number(selectedService.id),
        dentist_id: dentistId ? Number(dentistId) : null,
        start_at: selectedSlot.start_at,
        first_name: patient.firstName.trim(),
        last_name: patient.lastName.trim(),
        phone: patient.phone.trim(),
        email: patient.email.trim() || null,
      })

      if (!response.data?.reference) {
        throw new Error('La confirmation reçue est invalide. Contactez le cabinet avant de réserver à nouveau.')
      }

      navigate('/booking-confirmation', {
        state: { appointment: response.data, service: selectedService },
      })
    } catch (error) {
      setSubmitError(getErrorMessage(error))
      if (error.response?.status === 409) {
        setSelectedSlot(null)
        setStep(2)
        refresh()
      }
    } finally {
      setSubmitting(false)
    }
  }

  const goNext = () => {
    if (canContinue && step < 3) {
      setSubmitError('')
      setStep((current) => current + 1)
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <div className={styles.pageIntro}>
          <span className={styles.eyebrow}>Une visite en quelques étapes</span>
          <h1>Votre prochain sourire commence ici.</h1>
          <p>Choisissez votre soin et un créneau disponible. La réservation est confirmée après validation.</p>
        </div>

        <div className={styles.wizardLayout}>
          <section className={styles.wizardCard} aria-label="Réservation de rendez-vous">
            <ol className={styles.stepper} aria-label="Étapes de réservation">
              {steps.map((label, index) => {
                const complete = index < step
                const current = index === step
                return (
                  <li
                    className={`${styles.step} ${current ? styles.currentStep : ''} ${complete ? styles.completeStep : ''}`}
                    key={label}
                    aria-current={current ? 'step' : undefined}
                  >
                    <span className={styles.stepNumber}>
                      {complete ? <Check size={14} /> : index + 1}
                    </span>
                    <span className={styles.stepLabel}>{label}</span>
                    {index < steps.length - 1 && <span className={styles.stepLine} />}
                  </li>
                )
              })}
            </ol>

            {submitError && <Alert tone="error">{submitError}</Alert>}

            <LazyMotion features={domAnimation}>
            <AnimatePresence mode="wait" initial={false}>
              <m.div
                className={styles.stepContent}
                key={step}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
              >
                {step === 0 && (
                  <section>
                    <div className={styles.stepHeading}>
                      <span className={styles.stepEyebrow}>Étape 1 sur 4</span>
                      <h2>Quel soin recherchez-vous ?</h2>
                      <p>Sélectionnez un service pour afficher les disponibilités correspondantes.</p>
                    </div>
                    {servicesLoading && (
                      <div className={styles.loading}><LoaderCircle size={20} /> Chargement des soins...</div>
                    )}
                    {servicesError && <Alert tone="error">{servicesError}</Alert>}
                    {!servicesLoading && !servicesError && services.length === 0 && (
                      <div className={styles.emptyState}>
                        <Stethoscope size={22} />
                        <strong>Aucun soin disponible pour le moment.</strong>
                        <span>Veuillez contacter le cabinet pour plus d’informations.</span>
                      </div>
                    )}
                    {!servicesLoading && services.length > 0 && (
                      <>
                        <label className={styles.serviceFilter}>
                          Catégorie de soin
                          <select value={activeCategory} onChange={(event) => {
                            const next = event.target.value
                            setCategory(next)
                            if (selectedService && next && serviceCategory(selectedService) !== next) handleServiceSelect('')
                          }}>
                            <option value="">Toutes les catégories</option>
                            {serviceGroups.map((group) => <option key={group.name} value={group.name}>{group.name} ({group.services.length})</option>)}
                          </select>
                        </label>
                        {visibleGroups.map((group) => (
                          <div className={styles.serviceCategory} key={group.name}>
                            {!activeCategory && <h3>{group.name}</h3>}
                            <div className={styles.serviceGrid}>
                              {group.services.map((service, index) => {
                                const Icon = serviceIcons[index % serviceIcons.length]
                                const selected = String(service.id) === selectedServiceId
                                return (
                                  <button
                                    className={`${styles.serviceOption} ${selected ? styles.serviceSelected : ''}`}
                                    type="button"
                                    key={service.id}
                                    aria-pressed={selected}
                                    onClick={() => handleServiceSelect(service.id)}
                                  >
                                    {selected && <span className={styles.selectedCheck}><Check size={12} /></span>}
                                    <span className={styles.serviceIcon}><Icon size={20} /></span>
                                    <strong>{service.name}</strong>
                                    {service.description && <span className={styles.serviceDescription}>{service.description}</span>}
                                    <span className={styles.serviceMeta}>
                                      <span><Clock3 size={13} /> {service.duration_minutes} min</span>
                                      <span>{formatServicePrice(service.price)}</span>
                                    </span>
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        ))}
                      </>
                    )}
                  </section>
                )}

                {step === 1 && (
                  <section>
                    <div className={styles.stepHeading}>
                      <span className={styles.stepEyebrow}>Étape 2 sur 4</span>
                      <h2>Choisissez une date</h2>
                      <p>Les créneaux proposés tiennent compte du planning du cabinet.</p>
                    </div>
                    {selectedService && (
                      <div className={styles.selectedService}>
                        <span className={styles.serviceIcon}><Stethoscope size={18} /></span>
                        <span><small>Soin sélectionné</small><strong>{selectedService.name}</strong></span>
                        <button type="button" onClick={() => setStep(0)}>Modifier</button>
                      </div>
                    )}
                    <div className={styles.datePickerWrap}>
                      <label className={styles.field}>
                        Dentiste
                        <select value={dentistId} onChange={(event) => {
                          setDentistId(event.target.value)
                          setSelectedSlot(null)
                        }}>
                          <option value="">Premier dentiste disponible</option>
                          {dentists.map((dentist) => <option key={dentist.id} value={dentist.id}>{dentist.name}</option>)}
                        </select>
                      </label>
                      <DatePicker value={date} onChange={handleDateChange} />
                      {date && !bookableDate && <Alert tone="error">Choisissez une date à partir d’aujourd’hui.</Alert>}
                    </div>
                    <div className={styles.dateHint}>
                      <CalendarDays size={16} />
                      <span>Fuseau horaire : Africa/Casablanca</span>
                    </div>
                  </section>
                )}

                {step === 2 && (
                  <section>
                    <div className={styles.stepHeading}>
                      <span className={styles.stepEyebrow}>Étape 3 sur 4</span>
                      <h2>Un créneau à votre convenance</h2>
                      <p>{date ? `Disponibilités du ${new Intl.DateTimeFormat('fr-MA', { timeZone: 'Africa/Casablanca', dateStyle: 'long' }).format(new Date(`${date}T12:00:00Z`))}` : 'Choisissez une date pour consulter les disponibilités.'}</p>
                    </div>
                    {slotsLoading && (
                      <div className={styles.loading}><LoaderCircle size={20} /> Recherche des créneaux disponibles...</div>
                    )}
                    {slotsError && (
                      <Alert tone="error">
                        {slotsError}
                        <button className={styles.retryButton} type="button" onClick={refresh}>Réessayer</button>
                      </Alert>
                    )}
                    {!slotsLoading && !slotsError && (
                      <TimeSlotGrid slots={slots} selected={selectedSlot} onSelect={setSelectedSlot} />
                    )}
                    {selectedSlot && (
                      <div className={styles.slotNotice}><CircleCheck size={16} /> Créneau sélectionné</div>
                    )}
                  </section>
                )}

                {step === 3 && (
                  <section>
                    <div className={styles.stepHeading}>
                      <span className={styles.stepEyebrow}>Étape 4 sur 4</span>
                      <h2>Comment vous contacter ?</h2>
                      <p>Votre réservation ne nécessite pas de compte patient.</p>
                    </div>
                    <form id="appointment-form" className={styles.patientForm} onSubmit={submitBooking}>
                      <label className={styles.field}>
                        Prénom
                        <input autoComplete="given-name" name="firstName" required maxLength={100} value={patient.firstName} onChange={updatePatient} />
                      </label>
                      <label className={styles.field}>
                        Nom
                        <input autoComplete="family-name" name="lastName" required maxLength={100} value={patient.lastName} onChange={updatePatient} />
                      </label>
                      <label className={styles.field}>
                        Téléphone
                        <input autoComplete="tel" name="phone" type="tel" required value={patient.phone} onChange={updatePatient} />
                      </label>
                      <label className={styles.field}>
                        Email <span className={styles.optional}>Facultatif</span>
                        <input autoComplete="email" name="email" type="email" maxLength={255} value={patient.email} onChange={updatePatient} />
                      </label>
                      <p className={styles.privacyNote}><ShieldCheck size={15} /> Vos informations sont utilisées uniquement pour gérer votre rendez-vous.</p>
                    </form>
                  </section>
                )}
              </m.div>
            </AnimatePresence>
            </LazyMotion>

            <div className={styles.actions}>
              {step > 0 ? (
                <button className={styles.backButton} type="button" disabled={submitting} onClick={() => { setSubmitError(''); setStep((current) => current - 1) }}>
                  <ArrowLeft size={16} /> Retour
                </button>
              ) : <span />}
              {step < 3 ? (
                <button className={`btn btn-primary ${styles.continueButton}`} type="button" disabled={!canContinue} onClick={goNext}>
                  Continuer <ArrowRight size={16} />
                </button>
              ) : (
                <button className={`btn btn-primary ${styles.continueButton}`} type="submit" form="appointment-form" disabled={submitting}>
                  {submitting ? <><LoaderCircle className={styles.spinner} size={16} /> Réservation...</> : <>Confirmer ma réservation <ArrowRight size={16} /></>}
                </button>
              )}
            </div>
          </section>

          <BookingSummary service={selectedService} date={date} slot={selectedSlot} />
        </div>
      </div>
    </main>
  )
}
