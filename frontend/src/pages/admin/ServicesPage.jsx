import { useEffect, useState } from 'react'
import { Activity, Clock3, ListFilter, Plus, ShieldCheck, Sparkles, Stethoscope } from 'lucide-react'
import Alert from '../../components/common/Alert'
import Badge from '../../components/common/Badge'
import ServiceEditor from '../../components/dashboard/ServiceEditor'
import { adminService } from '../../services/adminService'
import { getAdminError, getRecords } from '../../utils/adminData'
import { groupServices } from '../../utils/serviceCatalog'

const serviceIcons = [Stethoscope, Sparkles, ShieldCheck, Activity]

function formatPrice(price) {
  return new Intl.NumberFormat('fr-MA', {
    style: 'currency',
    currency: 'MAD',
    maximumFractionDigits: 2,
  }).format(Number(price))
}

export default function ServicesPage() {
  const [services, setServices] = useState([])
  const [category, setCategory] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editor, setEditor] = useState(null)
  const [notice, setNotice] = useState('')
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    let active = true
    adminService.services()
      .then((response) => {
        if (active) {
          setError('')
          setServices(getRecords(response))
        }
      })
      .catch((requestError) => {
        if (active) setError(getAdminError(requestError, 'Impossible de charger les services du cabinet.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [revision])

  const groups = groupServices(services)
  const selectedGroup = groups.find((group) => group.name === category)
  const visibleServices = selectedGroup?.services ?? services

  return (
    <div className="workspace-page">
      <div className="workspace-page-intro">
        <div>
          <span className="workspace-eyebrow">Catalogue du cabinet</span>
          <h2>Services</h2>
          <p>Les soins et tarifs configurés pour les réservations en ligne.</p>
        </div>
        <button className="workspace-primary-button" type="button" disabled={loading || Boolean(editor)} onClick={() => {
          setNotice('')
          setEditor({ service: null })
        }}><Plus size={17} aria-hidden="true" /> Ajouter un soin</button>
      </div>
      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert tone="error">{error} <button type="button" className="btn btn-secondary" disabled={loading || Boolean(editor)} onClick={() => { setLoading(true); setRevision((value) => value + 1) }}>Réessayer</button></Alert>}
      {editor && <ServiceEditor service={editor.service} onClose={() => setEditor(null)} onRemoved={(id) => {
        setServices((list) => list.map((item) => item.id === id ? { ...item, is_active: false } : item))
        setNotice('Soin retiré des réservations en ligne.')
        setEditor(null)
      }} onSaved={(saved) => {
        setServices((list) => [...list.filter((item) => item.id !== saved.id), saved].sort((a, b) => a.name.localeCompare(b.name, 'fr')))
        setNotice('Soin enregistré.')
        setEditor(null)
      }} />}
      {loading ? (
        <div className="workspace-loading" role="status"><span className="workspace-spinner" /> Chargement des services...</div>
      ) : services.length === 0 ? (
        <div className="workspace-empty">Aucun service n’est configuré pour le moment.</div>
      ) : (
        <>
          <div className="workspace-toolbar">
            <label className="workspace-filter">
              <ListFilter size={16} aria-hidden="true" />
              <select aria-label="Catégorie de soin" value={selectedGroup?.name ?? ''} onChange={(event) => setCategory(event.target.value)}>
                <option value="">Toutes les catégories ({services.length})</option>
                {groups.map((group) => <option key={group.name} value={group.name}>{group.name} ({group.services.length})</option>)}
              </select>
            </label>
          </div>
          <div className="workspace-services">
            {visibleServices.map((service, index) => {
              const Icon = serviceIcons[index % serviceIcons.length]
              return (
                <article className={`workspace-service-card ${service.is_active ? '' : 'is-inactive'}`} key={service.id}>
                  <div className="workspace-service-top">
                    <span className="workspace-service-icon"><Icon size={21} /></span>
                    <Badge tone={service.is_active ? 'workspace-status workspace-status--confirmed' : 'workspace-status workspace-status--cancelled'}>
                      {service.is_active ? 'Actif' : 'Inactif'}
                    </Badge>
                  </div>
                  <h3>{service.name}</h3>
                  <p>{service.description || 'Aucune description renseignée.'}</p>
                  <div className="workspace-service-meta">
                    <span><Clock3 size={15} /> {service.duration_minutes} min</span>
                    <strong>{formatPrice(service.price)}</strong>
                  </div>
                  <div className="workspace-service-actions">
                    <button className="btn btn-secondary" type="button" aria-label={`Modifier ${service.name}`} disabled={Boolean(editor)} onClick={() => {
                      setNotice('')
                      setEditor({ service })
                    }}>Modifier</button>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
