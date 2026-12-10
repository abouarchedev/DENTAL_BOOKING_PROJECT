import { m } from 'framer-motion'
import { ArrowRight, Clock3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import styles from './ServiceCard.module.css'

export default function ServiceCard({ icon, name, description, duration, price, service }) {
  return (
    <m.article
      className={styles.card}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      whileHover={{ y: -5 }}
      transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <div className={styles.cardTop}>
        <span className={styles.iconWrap}>{icon}</span>
        <span className={styles.duration}><Clock3 size={13} /> {duration}</span>
      </div>
      <h3>{name}</h3>
      <p>{description}</p>
      <div className={styles.cardBottom}>
        <span className={styles.price}>{price}</span>
        <Link className={styles.chooseLink} to={`/booking?service=${encodeURIComponent(service)}`}>
          Choisir ce soin <ArrowRight size={16} />
        </Link>
      </div>
    </m.article>
  )
}
