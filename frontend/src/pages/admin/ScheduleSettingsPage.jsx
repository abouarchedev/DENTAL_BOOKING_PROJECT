import { useEffect, useState } from 'react'
import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { CalendarOff, Clock3, Plus } from 'lucide-react'
import Alert from '../../components/common/Alert'
import ScheduleExceptionEditor from '../../components/dashboard/ScheduleExceptionEditor'
import WorkingDayEditor from '../../components/dashboard/WorkingDayEditor'
import { adminService } from '../../services/adminService'
import { getAdminError, getRecords } from '../../utils/adminData'
import { formatCasablancaDate } from '../../utils/dateHelpers'

const weekdays = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']

function timeRange(item) {
  return item?.is_closed || !item ? 'Fermé' : `${item.start_time.slice(0, 5)} – ${item.end_time.slice(0, 5)}`
}

export default function ScheduleSettingsPage() {
  const [hours, setHours] = useState([])
  const [exceptions, setExceptions] = useState([])
  const [day, setDay] = useState(null)
  const [editor, setEditor] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    let active = true
    Promise.all([adminService.workingHours(), adminService.exceptions()])
      .then(([week, specialDates]) => {
        if (!active) return
        setHours(getRecords(week))
        setExceptions(getRecords(specialDates))
        setLoadError('')
      })
      .catch((error) => { if (active) setLoadError(getAdminError(error, 'Impossible de charger les horaires.')) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [revision])

  function startEditing(edit) {
    setActionError('')
    setNotice('')
    edit()
  }

  function saveException(saved) {
    setExceptions((list) => [...list.filter((item) => item.id !== saved.id), saved]
      .sort((a, b) => a.exception_date.localeCompare(b.exception_date)))
    setEditor(null)
    setNotice('Exception enregistrée.')
  }

  async function removeException(item) {
    if (deleting) return
    setDeleting(true)
    setActionError('')
    setNotice('')
    try {
      await adminService.deleteException(item.id)
      setExceptions((list) => list.filter((entry) => entry.id !== item.id))
      setNotice('Exception retirée. Les horaires habituels s’appliquent.')
    } catch (error) {
      setActionError(getAdminError(error, 'Impossible de retirer cette exception.'))
    } finally {
      setDeleting(false)
    }
  }

  const editing = day != null || Boolean(editor) || deleting

  return (
    <div className="workspace-page">
      <div className="workspace-page-intro">
        <div><h2>Horaires du cabinet</h2><p>Configurez les créneaux réservables selon l’heure de Casablanca.</p></div>
      </div>
      {notice && <Alert tone="success">{notice}</Alert>}
      {actionError && <Alert tone="error">{actionError}</Alert>}
      {loading ? <p className="workspace-loading" role="status">Chargement des horaires…</p>
        : loadError ? <Alert tone="error">{loadError} <button className="btn btn-secondary" type="button" onClick={() => { setLoading(true); setRevision((value) => value + 1) }}>Réessayer</button></Alert>
          : (
            <>
              <section className="workspace-panel workspace-request-card" aria-labelledby="weekly-settings-title">
                <div className="workspace-request-header">
                  <span className="manual-booking-icon"><Clock3 size={20} aria-hidden="true" /></span>
                  <div><h3 id="weekly-settings-title">Semaine habituelle</h3><p>Horaires et pauses par jour.</p></div>
                </div>
                <ul className="settings-list">
                  {weekdays.map((label, index) => {
                    const dayNumber = index + 1
                    const schedule = hours.find((item) => item.day_of_week === dayNumber)
                    return (
                      <li key={label}>
                        <div className="settings-row">
                          <div><strong>{label}</strong><span>{timeRange(schedule)}{schedule?.breaks?.length ? ` · ${schedule.breaks.length} pause(s)` : ''}</span></div>
                          <button type="button" className="btn btn-secondary" aria-label={`Modifier ${label}`} disabled={editing} onClick={() => startEditing(() => setDay(dayNumber))}>Modifier</button>
                        </div>
                        {day === dayNumber && <WorkingDayEditor day={dayNumber} label={label} schedule={schedule} onClose={() => setDay(null)} onSaved={(saved) => {
                          setHours((list) => [...list.filter((item) => item.day_of_week !== saved.day_of_week), saved])
                          setDay(null)
                          setNotice(`Horaires enregistrés pour ${label.toLowerCase()}.`)
                        }} />}
                      </li>
                    )
                  })}
                </ul>
              </section>
              <section className="workspace-panel workspace-request-card" aria-labelledby="exception-settings-title">
                <div className="settings-section-heading">
                  <div className="workspace-request-header">
                    <span className="manual-booking-icon"><CalendarOff size={20} aria-hidden="true" /></span>
                    <div><h3 id="exception-settings-title">Exceptions et congés</h3><p>Fermeture ou horaires différents pour une date.</p></div>
                  </div>
                  <button className="workspace-primary-button" type="button" disabled={editing} onClick={() => startEditing(() => setEditor({ exception: null }))}>
                    <Plus size={16} aria-hidden="true" /> Ajouter une exception
                  </button>
                </div>
                {editor && <ScheduleExceptionEditor exception={editor.exception} onClose={() => setEditor(null)} onSaved={saveException} />}
                {exceptions.length === 0 ? <p>Aucune exception enregistrée.</p> : <ul className="settings-list">
                  {exceptions.map((item) => {
                    const date = formatCasablancaDate(item.exception_date.slice(0, 10))
                    return (
                      <li key={item.id} className="settings-row">
                        <div><strong>{date}</strong><span>{timeRange(item)}{item.reason ? ` · ${item.reason}` : ''}</span></div>
                        <div className="settings-row-actions">
                          <button type="button" className="btn btn-secondary" aria-label={`Modifier l’exception du ${date}`} disabled={editing} onClick={() => startEditing(() => setEditor({ exception: item }))}>Modifier</button>
                          <AlertDialog.Root>
                            <AlertDialog.Trigger asChild>
                              <button type="button" className="btn workspace-cancel" aria-label={`Retirer l’exception du ${date}`} disabled={editing}>Retirer</button>
                            </AlertDialog.Trigger>
                            <AlertDialog.Portal>
                              <AlertDialog.Overlay className="workspace-dialog-overlay" />
                              <AlertDialog.Content className="workspace-dialog">
                                <AlertDialog.Title>Retirer cette exception ?</AlertDialog.Title>
                                <AlertDialog.Description>Les horaires habituels seront rétablis pour le {date}.</AlertDialog.Description>
                                <div className="workspace-dialog-actions">
                                  <AlertDialog.Cancel className="btn btn-secondary">Garder</AlertDialog.Cancel>
                                  <AlertDialog.Action className="btn workspace-danger-button" onClick={() => removeException(item)}>Retirer l’exception</AlertDialog.Action>
                                </div>
                              </AlertDialog.Content>
                            </AlertDialog.Portal>
                          </AlertDialog.Root>
                        </div>
                      </li>
                    )
                  })}
                </ul>}
              </section>
            </>
          )}
    </div>
  )
}
