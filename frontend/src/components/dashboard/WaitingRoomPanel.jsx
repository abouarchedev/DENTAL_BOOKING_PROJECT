import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import Alert from '../common/Alert'
import WaitingRoomList from './WaitingRoomList'
import { adminService } from '../../services/adminService'
import { getAdminError } from '../../utils/adminData'

export default function WaitingRoomPanel({ role, onConsultationChanged }) {
  const [room, setRoom] = useState(null)
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let request
    async function refresh() {
      request?.abort()
      const controller = new AbortController()
      request = controller
      try {
        const { data } = await adminService.waitingRoom({ signal: controller.signal })
        if (!controller.signal.aborted) {
          setRoom(data)
          setLoadError('')
        }
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(getAdminError(error, 'Impossible d’actualiser la salle d’attente.'))
      }
    }
    refresh()
    function refreshVisible() {
      if (!document.hidden) refresh()
    }
    const timer = window.setInterval(refreshVisible, 30_000)
    document.addEventListener('visibilitychange', refreshVisible)
    return () => {
      request?.abort()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshVisible)
    }
  }, [revision])

  async function update(id, action) {
    if (busy) return
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      if (action === 'start') await adminService.startConsultation(id)
      else await adminService.completeConsultation(id)
      setRoom(null)
      setNotice(action === 'start' ? 'Consultation démarrée.' : 'Consultation terminée.')
      onConsultationChanged()
    } catch (error) {
      setActionError(getAdminError(error, 'Impossible de mettre à jour la consultation.'))
    } finally {
      setRevision((value) => value + 1)
      setBusy(false)
    }
  }

  return (
    <section className="workspace-panel workspace-waiting-panel" aria-label="Salle d’attente">
      <div className="workspace-panel-heading">
        <div><h3>Salle d’attente</h3></div>
        <button className="workspace-icon-button" type="button" disabled={busy} onClick={() => setRevision((value) => value + 1)}>
          <RefreshCw size={15} aria-hidden="true" /> Actualiser
        </button>
      </div>
      {notice && <Alert tone="success">{notice}</Alert>}
      {loadError && <Alert tone="error">{loadError}{room && ' Dernières données affichées.'}</Alert>}
      {actionError && <Alert tone="error">{actionError}</Alert>}
      {room ? <WaitingRoomList appointments={room.waiting} active={room.in_consultation} disabled={busy || Boolean(loadError)}
        onStart={role === 'dentist' ? (id) => update(id, 'start') : undefined}
        onComplete={role === 'dentist' ? (id) => update(id, 'complete') : undefined} />
        : !loadError && <p className="workspace-loading" role="status">Chargement de la salle d’attente…</p>}
    </section>
  )
}
