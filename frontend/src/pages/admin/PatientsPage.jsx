import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Search, UserRound } from 'lucide-react'
import Alert from '../../components/common/Alert'
import { adminService } from '../../services/adminService'
import { getAdminError, getPagination, getRecords } from '../../utils/adminData'

function patientName(patient) {
  return [patient.first_name, patient.last_name].filter(Boolean).join(' ') || 'Patient'
}

export default function PatientsPage() {
  const [patients, setPatients] = useState([])
  const [pagination, setPagination] = useState({ currentPage: 1, lastPage: 1, total: 0 })
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    adminService.patients({ page })
      .then((response) => {
        if (!active) return
        setError('')
        const records = getRecords(response)
        setPatients(records)
        setPagination(getPagination(response, records.length))
      })
      .catch((requestError) => {
        if (active) setError(getAdminError(requestError, 'Impossible de charger le répertoire des patients.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [page])

  const filteredPatients = patients.filter((patient) => (
    [patient.first_name, patient.last_name, patient.phone, patient.email]
      .join(' ')
      .toLocaleLowerCase('fr')
      .includes(search.trim().toLocaleLowerCase('fr'))
  ))

  return (
    <div className="workspace-page">
      <div className="workspace-page-intro">
        <div>
          <span className="workspace-eyebrow">Répertoire du cabinet</span>
          <h2>Patients</h2>
          <p>Les coordonnées des patients ayant pris rendez-vous au cabinet.</p>
        </div>
        <span className="workspace-total">{pagination.total} patients</span>
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      <section className="workspace-panel workspace-list-panel">
        <label className="workspace-search workspace-search-inline">
          <Search size={17} aria-hidden="true" />
          <input
            aria-label="Rechercher un patient"
            placeholder="Nom, téléphone ou e-mail..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        {loading ? (
          <div className="workspace-loading" role="status"><span className="workspace-spinner" /> Chargement des patients...</div>
        ) : (
          <div className="workspace-table-scroll">
            <table className="workspace-table">
              <thead><tr><th>Patient</th><th>Téléphone</th><th>E-mail</th><th>Date de naissance</th></tr></thead>
              <tbody>
                {filteredPatients.map((patient) => (
                  <tr key={patient.id}>
                    <td>
                      <span className="workspace-patient">
                        <span className="workspace-avatar"><UserRound size={15} /></span>
                        <strong>{patientName(patient)}</strong>
                      </span>
                    </td>
                    <td>{patient.phone || '—'}</td>
                    <td>{patient.email || '—'}</td>
                    <td>{patient.date_of_birth || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredPatients.length === 0 && (
              <div className="workspace-empty-inline">
                {search ? 'Aucun patient ne correspond à cette recherche.' : 'Aucun patient trouvé.'}
              </div>
            )}
          </div>
        )}
        <div className="workspace-pagination">
          <span>Page {pagination.currentPage} sur {pagination.lastPage}</span>
          <div>
            <button type="button" aria-label="Page précédente" disabled={loading || page <= 1} onClick={() => { setLoading(true); setPage((current) => Math.max(1, current - 1)) }}><ChevronLeft size={17} /></button>
            <button type="button" aria-label="Page suivante" disabled={loading || page >= pagination.lastPage} onClick={() => { setLoading(true); setPage((current) => Math.min(pagination.lastPage, current + 1)) }}><ChevronRight size={17} /></button>
          </div>
        </div>
      </section>
    </div>
  )
}
