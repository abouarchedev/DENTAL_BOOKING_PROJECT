import { useEffect, useState } from 'react'
import { CalendarClock, CalendarX2, Inbox } from 'lucide-react'
import Alert from '../../components/common/Alert'
import RescheduleForm from '../../components/dashboard/RescheduleForm'
import { adminService } from '../../services/adminService'
import { getAdminError, getPagination, getRecords } from '../../utils/adminData'
import { formatCasablancaDate, formatCasablancaTime } from '../../utils/dateHelpers'

function appointmentTime(iso) {
  return `${formatCasablancaDate(iso)} à ${formatCasablancaTime(iso)}`
}

export default function AppointmentRequestsPage() {
  const [page, setPage] = useState(1)
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)
  const [selection, setSelection] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const key = `${page}:${revision}`
  const current = result?.key === key ? result : null

  useEffect(() => {
    const controller = new AbortController()
    adminService.appointmentRequests(page, { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return
        const pagination = getPagination(response)
        if (page > pagination.lastPage) setPage(pagination.lastPage)
        else setResult({ key, records: getRecords(response), pagination })
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) setResult({ key, error: getAdminError(requestError, 'Impossible de charger les demandes.') })
      })
    return () => controller.abort()
  }, [key, page])

  function choose(id, action) {
    setError('')
    setNotice('')
    setSelection({ id, action })
  }

  async function resolve(request, decision, startAt) {
    if (saving) return
    setSaving(true)
    setError('')
    try {
      await adminService.resolveAppointmentRequest(request.id, decision, startAt)
      setSelection(null)
      setNotice(decision === 'approved' ? 'Demande acceptée. Le rendez-vous a été mis à jour.' : 'Demande refusée.')
      setRevision((value) => value + 1)
    } catch (requestError) {
      if (startAt) throw requestError
      setError(getAdminError(requestError, 'Impossible de traiter la demande.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="workspace-page">
      <div className="workspace-page-intro">
        <div><h2>Demandes des patients</h2><p>Traitez les annulations et changements de créneau envoyés en ligne.</p></div>
        {current?.pagination && <div className="manual-booking-actions">
          <span className="workspace-total">{current.pagination.total} en attente</span>
          <button className="btn btn-secondary" type="button" disabled={Boolean(selection)} onClick={() => { setNotice(''); setRevision((value) => value + 1) }}>Actualiser</button>
        </div>}
      </div>
      {notice && <Alert tone="success">{notice}</Alert>}
      {!current && <p className="workspace-loading" role="status">Chargement des demandes…</p>}
      {current?.error && <Alert tone="error">{current.error} <button type="button" className="btn btn-secondary" onClick={() => setRevision((value) => value + 1)}>Réessayer</button></Alert>}
      {current?.records?.length === 0 && <div className="workspace-panel workspace-empty"><Inbox size={22} aria-hidden="true" /> Aucune demande en attente.</div>}
      {current?.records?.map((request) => {
        const appointment = request.appointment
        const isMove = request.type === 'reschedule'
        const action = selection?.id === request.id ? selection.action : null
        const Icon = isMove ? CalendarClock : CalendarX2
        return (
          <section className="workspace-panel workspace-request-card" key={request.id}>
            <div className="workspace-request-header">
              <span className="manual-booking-icon"><Icon size={21} aria-hidden="true" /></span>
              <div>
                <h3>{isMove ? 'Changement de créneau' : 'Annulation'}</h3>
                <p>{appointment.patient?.first_name} {appointment.patient?.last_name} · {appointment.service?.name}</p>
              </div>
            </div>
            <dl className="workspace-request-details">
              <div><dt>Rendez-vous actuel</dt><dd>{appointmentTime(appointment.start_at)}</dd></div>
              {isMove && <div><dt>Créneau demandé</dt><dd>{request.requested_start_at ? appointmentTime(request.requested_start_at) : 'Non précisé'}</dd></div>}
              {request.reason && <div><dt>Message du patient</dt><dd>{request.reason}</dd></div>}
            </dl>
            {!action && <div className="manual-booking-actions">
              <button type="button" className="btn btn-secondary" disabled={saving || Boolean(selection)} onClick={() => choose(request.id, 'rejected')}>Refuser</button>
              <button type="button" className="workspace-primary-button" disabled={saving || Boolean(selection)} onClick={() => choose(request.id, isMove ? 'reschedule' : 'approved')}>
                {isMove ? 'Choisir un créneau' : 'Accepter'}
              </button>
            </div>}
            {action === 'reschedule' && <RescheduleForm appointment={appointment} preferredStart={request.requested_start_at}
              onClose={() => setSelection(null)} onSubmit={(startAt) => resolve(request, 'approved', startAt)} />}
            {(action === 'approved' || action === 'rejected') && (
              <div className="workspace-reschedule">
                <p>{action === 'approved' ? 'Le rendez-vous sera annulé et son créneau sera libéré.' : 'Le rendez-vous sera conservé.'}</p>
                {error && <Alert tone="error">{error}</Alert>}
                <div className="manual-booking-actions">
                  <button type="button" className="btn btn-secondary" disabled={saving} onClick={() => setSelection(null)}>Retour</button>
                  <button type="button" className={action === 'approved' ? 'btn workspace-danger-button' : 'workspace-primary-button'} disabled={saving} onClick={() => resolve(request, action)}>
                    {saving ? 'Enregistrement…' : action === 'approved' ? 'Confirmer l’annulation' : 'Confirmer le refus'}
                  </button>
                </div>
              </div>
            )}
          </section>
        )
      })}
      {current?.pagination?.lastPage > 1 && <div className="workspace-pagination">
        <span>Page {page} sur {current.pagination.lastPage}</span>
        <div>
          <button type="button" disabled={page <= 1 || Boolean(selection)} onClick={() => setPage(page - 1)} aria-label="Page précédente">‹</button>
          <button type="button" disabled={page >= current.pagination.lastPage || Boolean(selection)} onClick={() => setPage(page + 1)} aria-label="Page suivante">›</button>
        </div>
      </div>}
    </div>
  )
}
