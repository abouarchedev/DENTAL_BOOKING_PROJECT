import { useEffect, useState } from 'react'
import api, { getCsrfCookie } from '../../services/api'
import Alert from '../../components/common/Alert'

const roles = { admin: 'Administrateur', dentist: 'Dentiste', secretary: 'Secrétariat', patient: 'Patient' }

export default function StaffAccountsPage() {
  const [filters, setFilters] = useState({ page: 1 })
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    api.get('/admin/users', { params: filters, signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setData(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Impossible de charger les comptes.')
      })
    return () => controller.abort()
  }, [filters])

  function search(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const search = form.get('search').trim()
    const role = form.get('role')
    setError('')
    setData(null)
    setFilters({ page: 1, search: search || undefined, role: role || undefined })
  }

  async function update() {
    setSaving(true)
    setError('')
    try {
      await getCsrfCookie()
      const { data: account } = await api.patch(`/admin/users/${selected.id}`, { is_active: !selected.is_active })
      setData((current) => ({ ...current, data: current.data.map((item) => item.id === account.id ? account : item) }))
      setSelected(null)
    } catch {
      setError('Impossible de modifier ce compte.')
    } finally {
      setSaving(false)
    }
  }

  function goToPage(page) {
    setData(null)
    setError('')
    setFilters((current) => ({ ...current, page }))
  }

  return (
    <section className="workspace-page workspace-panel">
      <h2>Gestion des comptes</h2>
      <form className="d-flex flex-wrap align-items-end gap-3" onSubmit={search}>
        <label className="field">Nom ou e-mail<input name="search" maxLength={100} /></label>
        <label className="field">Rôle<select name="role">
          <option value="">Tous les rôles</option>
          {Object.entries(roles).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
        </select></label>
        <button className="btn btn-primary">Rechercher</button>
      </form>
      {error && <Alert tone="error">{error}</Alert>}
      {!data && !error && <p role="status">Chargement des comptes…</p>}
      {data?.data.length === 0 && <p>Aucun compte trouvé.</p>}
      {data?.data.length > 0 && (
        <ul className="d-grid gap-3">
          {data.data.map((account) => (
            <li key={account.id}>
              <strong>{account.name}</strong> · {roles[account.role]} · {account.is_active ? 'Actif' : 'Désactivé'}
              <div>{account.email}</div>
              {account.role !== 'admin' && <button className="btn btn-secondary" onClick={() => setSelected(account)}>{account.is_active ? 'Désactiver' : 'Réactiver'}</button>}
            </li>
          ))}
        </ul>
      )}
      {selected && (
        <section aria-label="Confirmer la modification" className="workspace-panel">
          <p>{selected.is_active ? 'Désactiver' : 'Réactiver'} le compte de {selected.name} ?</p>
          <button className="btn btn-primary" disabled={saving} onClick={update}>Confirmer</button>
          <button className="btn btn-secondary" disabled={saving} onClick={() => setSelected(null)}>Retour</button>
        </section>
      )}
      {data?.last_page > 1 && (
        <nav className="d-flex gap-3" aria-label="Pages des comptes">
          <button disabled={filters.page === 1} onClick={() => goToPage(filters.page - 1)}>Précédent</button>
          <button disabled={filters.page >= data.last_page} onClick={() => goToPage(filters.page + 1)}>Suivant</button>
        </nav>
      )}
    </section>
  )
}
