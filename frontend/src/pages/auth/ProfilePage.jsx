import { useState } from 'react'
import { Link } from 'react-router-dom'
import useAuth from '../../hooks/useAuth'

export default function ProfilePage() {
  const { user, updateProfile, changePassword } = useAuth()
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(false)

  async function submit(event, save, success) {
    event.preventDefault()
    const form = event.currentTarget
    setBusy(true)
    setStatus(null)
    try {
      await save(Object.fromEntries(new FormData(form)))
      form.reset()
      setStatus({ message: success })
    } catch (error) {
      const errors = Object.values(error.response?.data?.errors ?? {}).flat()
      setStatus({ message: errors.join(' ') || 'Impossible d’enregistrer la modification.', error: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>Mon profil</h1>
        <p>{user.email}</p>
        <form className="d-grid gap-3" onSubmit={(event) => submit(event, updateProfile, 'Profil mis à jour.')}>
          <label className="field">Nom affiché<input key={user.name} name="name" defaultValue={user.name} maxLength={255} required /></label>
          <button className="btn btn-primary" disabled={busy}>Enregistrer mon nom</button>
        </form>
        <form className="d-grid gap-3 mt-4" onSubmit={(event) => submit(event, changePassword, 'Mot de passe modifié.')}>
          <label className="field">Mot de passe actuel<input name="current_password" type="password" autoComplete="current-password" required /></label>
          <label className="field">Nouveau mot de passe<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label>
          <label className="field">Confirmer le mot de passe<input name="password_confirmation" type="password" autoComplete="new-password" required /></label>
          <button className="btn btn-primary" disabled={busy}>Modifier mon mot de passe</button>
        </form>
        {status && <p role={status.error ? 'alert' : 'status'}>{status.message}</p>}
        <p><Link to={user.role === 'patient' ? '/patient' : '/admin'}>Retour à mon espace</Link></p>
      </section>
    </main>
  )
}
