import { Link } from 'react-router-dom'

export default function RouteMessage({ forbidden = false }) {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>{forbidden ? 'Accès non autorisé' : 'Page introuvable'}</h1>
        <p>{forbidden ? 'Votre compte ne peut pas accéder à cet espace.' : 'Vérifiez l’adresse ou retournez à l’accueil.'}</p>
        <Link className="btn btn-primary" to="/">Retour à l’accueil</Link>
      </section>
    </main>
  )
}
