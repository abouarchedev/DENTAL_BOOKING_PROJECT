import { useEffect, useRef, useState } from 'react'
import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Filter } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import Alert from '../../components/common/Alert'
import AppointmentTable from '../../components/dashboard/AppointmentTable'
import ManualBookingForm from '../../components/dashboard/ManualBookingForm'
import RescheduleForm from '../../components/dashboard/RescheduleForm'
import { adminService } from '../../services/adminService'
import useAuth from '../../hooks/useAuth'
import { getAdminError, getPagination, getRecords } from '../../utils/adminData'
import { formatCasablancaDate, formatCasablancaTime, getCasablancaDateKey } from '../../utils/dateHelpers'

export default function AppointmentsPage() {
  const [params] = useSearchParams()
  const [notice, setNotice] = useState('')
  const search = (params.get('search') || '').trim().slice(0, 100)
  return <AppointmentResults key={search} search={search} notice={notice} setNotice={setNotice} />
}

function AppointmentResults({ search, notice, setNotice }) {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [date, setDate] = useState(() => search ? '' : (searchParams.get('date') || getCasablancaDateKey()))
  const [status, setStatus] = useState('')
  const [appointments, setAppointments] = useState([])
  const [pagination, setPagination] = useState({ currentPage: 1, lastPage: 1, total: 0 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const [listError, setListError] = useState('')
  const [reload, setReload] = useState(0)
  const [creating, setCreating] = useState(false)
  const [moveTarget, setMoveTarget] = useState(null)
  const [confirmation, setConfirmation] = useState(null)
  const actionTrigger = useRef(null)
  const heading = useRef(null)

  function handleCreated(appointment) {
    setNotice(`Rendez-vous confirmé. Référence ${appointment.reference}`)
    setCreating(false)
    showAppointment(appointment)
  }

  function showAppointment(appointment) {
    setDate(getCasablancaDateKey(new Date(appointment.start_at)))
    setStatus('')
    setPage(1)
    setLoading(true)
    setReload((current) => current + 1)
    if (searchParams.has('search')) {
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('search')
      nextParams.set('date', getCasablancaDateKey(new Date(appointment.start_at)))
      setSearchParams(nextParams, { replace: true })
    }
  }

  useEffect(() => {
    let active = true

    adminService.appointments({
      ...(date ? { date } : {}),
      ...(status ? { status } : {}),
      ...(search ? { search } : {}),
      page,
    })
      .then((response) => {
        if (!active) return
        setListError('')
        const records = getRecords(response)
        setAppointments(records)
        setPagination(getPagination(response, records.length))
      })
      .catch((requestError) => {
        if (active) setListError(getAdminError(requestError, 'Impossible de charger les rendez-vous.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [date, status, search, page, reload])

  const runAction = async (appointment, action) => {
    if (busyId != null) return
    setBusyId(appointment.id)
    setError('')
    try {
      const perform = {
        cancel: adminService.cancelAppointment,
        'check-in': adminService.checkIn,
        'no-show': adminService.markNoShow,
      }[action]
      await perform(appointment.id)
      setLoading(true)
      setReload((current) => current + 1)
    } catch (requestError) {
      setError(getAdminError(requestError, 'Cette action n’a pas pu être effectuée. Actualisez la page et réessayez.'))
    } finally {
      setBusyId(null)
    }
  }

  const target = confirmation?.appointment
  const confirmNoShow = confirmation?.action === 'no-show'
  const patientName = [target?.patient?.first_name, target?.patient?.last_name].filter(Boolean).join(' ')

  function confirmAction(action, appointment, trigger) {
    actionTrigger.current = trigger
    setConfirmation({ action, appointment })
  }

  return (
    <div className="workspace-page">
      <div className="workspace-page-intro">
        <div>
          <span className="workspace-eyebrow">Agenda du cabinet</span>
          <h2 ref={heading} tabIndex={-1}>Rendez-vous</h2>
          <p>Consultez les visites planifiées et suivez les arrivées.</p>
        </div>
        {['secretary', 'admin'].includes(user?.role) && !creating && !moveTarget ? (
          <button type="button" className="workspace-primary-button" onClick={() => { setNotice(''); setCreating(true) }}>
            <CalendarPlus size={17} aria-hidden="true" /> Nouveau rendez-vous
          </button>
        ) : <span className="workspace-total">{pagination.total} au total</span>}
      </div>

      {creating && <ManualBookingForm onClose={() => setCreating(false)} onCreated={handleCreated} />}
      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      <section className="workspace-panel workspace-list-panel">
        <div className="workspace-toolbar">
          <label className="workspace-filter">
            <CalendarDays size={17} />
            <span className="workspace-visually-hidden">Filtrer par date</span>
            <input type="date" value={date} onChange={(event) => { setLoading(true); setDate(event.target.value); setPage(1) }} />
          </label>
          <label className="workspace-filter">
            <Filter size={17} />
            <span className="workspace-visually-hidden">Filtrer par statut</span>
            <select value={status} onChange={(event) => { setLoading(true); setStatus(event.target.value); setPage(1) }}>
              <option value="">Tous les statuts</option>
              <option value="confirmed">Confirmé</option>
              <option value="completed">Terminé</option>
              <option value="cancelled">Annulé</option>
              <option value="no_show">Absent</option>
            </select>
          </label>
          <span className="workspace-filter-caption">Fuseau horaire : Casablanca</span>
        </div>
        {loading ? (
          <div className="workspace-loading" role="status"><span className="workspace-spinner" /> Chargement des rendez-vous...</div>
        ) : listError ? (
          <div className="workspace-planning-feedback">
            <Alert tone="error">{listError}</Alert>
            <button className="btn btn-secondary" type="button" onClick={() => { setLoading(true); setReload((current) => current + 1) }}>Réessayer</button>
          </div>
        ) : (
          <AppointmentTable
            appointments={appointments}
            role={user?.role}
            onCheckIn={(appointment) => runAction(appointment, 'check-in')}
            onCancel={(appointment, trigger) => confirmAction('cancel', appointment, trigger)}
            onNoShow={(appointment, trigger) => confirmAction('no-show', appointment, trigger)}
            busyId={moveTarget?.id ?? busyId}
            onReschedule={(appointment) => {
              setNotice('')
              setError('')
              setMoveTarget(appointment)
            }}
            showDate
          />
        )}
        {!listError && <div className="workspace-pagination">
          <span>Page {pagination.currentPage} sur {pagination.lastPage}</span>
          <div>
            <button
              type="button"
              aria-label="Page précédente"
              disabled={loading || page <= 1}
              onClick={() => { setLoading(true); setPage((current) => Math.max(1, current - 1)) }}
            ><ChevronLeft size={17} /></button>
            <button
              type="button"
              aria-label="Page suivante"
              disabled={loading || page >= pagination.lastPage}
              onClick={() => { setLoading(true); setPage((current) => Math.min(pagination.lastPage, current + 1)) }}
            ><ChevronRight size={17} /></button>
          </div>
        </div>}
      </section>
      {moveTarget && <section className="workspace-panel workspace-request-card" aria-label="Nouveau créneau">
            <h3>Déplacer le rendez-vous</h3>
            <p>{moveTarget.patient?.first_name} {moveTarget.patient?.last_name} · {moveTarget.service?.name} · {formatCasablancaDate(moveTarget.start_at)} à {formatCasablancaTime(moveTarget.start_at)}</p>
            <RescheduleForm key={moveTarget.id} appointment={moveTarget} onClose={() => setMoveTarget(null)} onSubmit={async (startAt) => {
              const { data } = await adminService.rescheduleAppointment(moveTarget.id, startAt)
              setMoveTarget(null)
              setNotice('Le rendez-vous a été déplacé.')
              showAppointment(data.data)
            }} />
      </section>}
      <AlertDialog.Root open={Boolean(confirmation)} onOpenChange={(open) => { if (!open) setConfirmation(null) }}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="workspace-dialog-overlay" />
          <AlertDialog.Content className="workspace-dialog" onCloseAutoFocus={(event) => {
            event.preventDefault()
            const trigger = actionTrigger.current
            if (trigger?.isConnected && !trigger.disabled) trigger.focus()
            else heading.current?.focus()
          }}>
            <AlertDialog.Title>{confirmNoShow ? 'Confirmer l’absence ?' : 'Annuler ce rendez-vous ?'}</AlertDialog.Title>
            <AlertDialog.Description>
              {target && <>{patientName || 'Patient'} · {formatCasablancaDate(target.start_at)} à {formatCasablancaTime(target.start_at)}. {confirmNoShow ? 'Le rendez-vous sera marqué absent.' : 'Le créneau sera de nouveau réservable.'}</>}
            </AlertDialog.Description>
            <div className="workspace-dialog-actions">
              <AlertDialog.Cancel className="btn btn-secondary">{confirmNoShow ? 'Retour' : 'Garder le rendez-vous'}</AlertDialog.Cancel>
              <AlertDialog.Action className="btn workspace-danger-button" onClick={() => { if (confirmation) runAction(target, confirmation.action) }}>
                {confirmNoShow ? 'Confirmer l’absence' : 'Confirmer l’annulation'}
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  )
}
