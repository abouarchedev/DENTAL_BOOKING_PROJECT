import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import useAuth from '../../hooks/useAuth'

export default function LoginPage() {
  const { login, loading, user } = useAuth()
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to={user.role === 'patient' ? '/patient' : '/admin'} replace />

  async function submit(event) {
    event.preventDefault()
    if (loading || submitting) return

    const form = new FormData(event.currentTarget)
    setError('')
    setSubmitting(true)

    try {
      await login({
        email: String(form.get('email')).trim(),
        password: String(form.get('password')),
      })
    } catch (error) {
      setError(
        error.response?.data?.errors?.email?.[0]
          || error.response?.data?.message
          || 'Connexion impossible. Réessayez.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand" to="/">
          <span className="brand-mark">D</span>
          <span>Dental Booking</span>
        </Link>
        <h1>Bienvenue</h1>
        <p className="muted">Connectez-vous à votre espace.</p>

        <form onSubmit={submit}>
          <label className="field" style={{ marginTop: 22 }}>
            Email
            <input name="email" type="email" autoComplete="username" required />
          </label>
          <label className="field" style={{ marginTop: 14 }}>
            Mot de passe
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="btn btn-primary" style={{ width: '100%', marginTop: 20 }} disabled={loading || submitting}>
            {submitting ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>
        <p><Link to="/register">Créer un compte patient</Link></p>
        <p><Link to="/forgot-password">Mot de passe oublié ?</Link></p>
      </section>
    </main>
  )
}
