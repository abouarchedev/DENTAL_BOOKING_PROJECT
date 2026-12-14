import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import useAuth from '../../hooks/useAuth'

export default function RegisterPage() {
  const { register, user, loading } = useAuth()
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to={user.role === 'patient' ? '/patient' : '/admin'} replace />

  async function submit(event) {
    event.preventDefault()
    const details = Object.fromEntries(new FormData(event.currentTarget))
    setSubmitting(true)
    setMessage('')
    try {
      await register(details)
    } catch (error) {
      const errors = Object.values(error.response?.data?.errors ?? {}).flat()
      setMessage(errors.join(' ') || 'Inscription impossible. Réessayez.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>Créer un compte patient</h1>
        <form className="d-grid gap-3" onSubmit={submit}>
          <label className="field">Prénom<input name="first_name" autoComplete="given-name" maxLength={100} required /></label>
          <label className="field">Nom<input name="last_name" autoComplete="family-name" maxLength={100} required /></label>
          <label className="field">Téléphone<input name="phone" type="tel" autoComplete="tel" required /></label>
          <label className="field">Adresse e-mail<input name="email" type="email" autoComplete="email" required /></label>
          <label className="field">Mot de passe<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label>
          <label className="field">Confirmer le mot de passe<input name="password_confirmation" type="password" autoComplete="new-password" required /></label>
          {message && <p role="alert">{message}</p>}
          <button className="btn btn-primary" disabled={submitting || loading}>
            {submitting ? 'Inscription…' : 'Créer mon compte'}
          </button>
        </form>
        <p><Link to="/login">J’ai déjà un compte</Link></p>
      </section>
    </main>
  )
}
