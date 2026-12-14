import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../services/api'
import styles from './HomePage.module.css'

const weekdays = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']

function OpeningHours() {
  const [state, setState] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    api.get('/clinic/opening-hours', { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setState({ hours: data })
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ error: true })
      })
    return () => controller.abort()
  }, [])

  if (!state) return <p role="status">Chargement des horaires…</p>
  if (state.error) return <p role="alert">Les horaires ne sont pas disponibles pour le moment.</p>
  if (state.hours.length === 0) return <p>Les horaires n’ont pas encore été renseignés.</p>

  return (
    <dl>
      {state.hours.map((hour) => (
        <div className="d-flex flex-wrap gap-2" key={hour.day_of_week}>
          <dt>{weekdays[hour.day_of_week - 1]}</dt>
          <dd>{hour.is_closed ? 'Fermé' : `${hour.start_time.slice(0, 5)} à ${hour.end_time.slice(0, 5)}`}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function ClinicPage({ screen }) {
  const pages = {
    about: {
      title: 'Le cabinet',
      content: <><p>Dental Booking facilite la préparation d’une visite au cabinet dentaire à Casablanca. Consultez le catalogue et les disponibilités avant de prendre rendez-vous.</p><Link className={styles.primary} to="/soins">Découvrir les soins</Link></>,
    },
    contact: {
      title: 'Localisation et horaires',
      content: <><p>Casablanca, Maroc</p><OpeningHours /><p>Les créneaux en ligne tiennent compte des fermetures et des rendez-vous déjà réservés.</p><Link className={styles.primary} to="/booking">Consulter le calendrier</Link></>,
    },
    privacy: {
      title: 'Confidentialité',
      content: <><p>Notice de démonstration à valider avant une mise en service.</p><p>Les coordonnées saisies servent à créer le compte, confirmer la réservation et permettre au cabinet de gérer le rendez-vous. Le cookie de session permet de conserver la connexion. L’accès aux informations du compte est réservé au patient connecté et aux utilisateurs autorisés du cabinet.</p><p>Les coordonnées du responsable et les durées de conservation doivent être renseignées pour le cabinet exploitant.</p></>,
    },
    terms: {
      title: 'Conditions d’utilisation',
      content: <><p>Conditions de démonstration à valider avant une mise en service.</p><p>Le site permet de réserver un rendez-vous et de demander un report ou une annulation. Une demande est en attente jusqu’à son traitement par le cabinet. Pour une urgence médicale, contactez les services d’urgence ou un professionnel de santé.</p></>,
    },
  }
  const { title, content } = pages[screen]
  return <main className={styles.section}><h1>{title}</h1>{content}</main>
}
