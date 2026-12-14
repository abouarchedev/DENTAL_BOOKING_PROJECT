import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import api, { getCsrfCookie } from '../../services/api'

export default function PasswordPage({ reset = false }) {
  const { hash } = useLocation()
  const params = new URLSearchParams(hash.slice(1))
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(false)
  const token = params.get('token')

  async function submit(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    setStatus(null)
    setBusy(true)
    try {
      await getCsrfCookie()
      const { data } = await api.post(reset ? '/reset-password' : '/forgot-password', reset ? { ...values, token } : values)
      setStatus({ message: data.message })
    } catch (error) {
      const errors = Object.values(error.response?.data?.errors ?? {}).flat()
      setStatus({ message: errors.join(' ') || 'La demande a échoué. Réessayez.', error: true })
    } finally {
      setBusy(false)
    }
  }

  const missingToken = reset && !token
  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>{reset ? 'Réinitialiser mon mot de passe' : 'Mot de passe oublié'}</h1>
        {missingToken && <p role="alert">Ce lien est incomplet. <Link to="/forgot-password">Demander un nouveau lien</Link></p>}
        {!missingToken && (!status || status.error) && (
          <form className="d-grid gap-3" onSubmit={submit}>
            <label className="field">Adresse e-mail<input name="email" type="email" autoComplete="email" defaultValue={params.get('email') ?? ''} required /></label>
            {reset && (
              <>
                <label className="field">Nouveau mot de passe<input name="password" type="password" autoComplete="new-password" minLength={12} required /></label>
                <label className="field">Confirmer le mot de passe<input name="password_confirmation" type="password" autoComplete="new-password" required /></label>
              </>
            )}
            <button className="btn btn-primary" disabled={busy}>
              {busy ? 'En cours…' : reset ? 'Enregistrer le mot de passe' : 'Demander un lien'}
            </button>
          </form>
        )}
        {status && <p role={status.error ? 'alert' : 'status'}>{status.message}</p>}
        <p><Link to="/login">Retour à la connexion</Link></p>
      </section>
    </main>
  )
}
