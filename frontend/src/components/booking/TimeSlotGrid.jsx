import { Clock3 } from 'lucide-react'
import { formatCasablancaTime, getCasablancaHour } from '../../utils/dateHelpers'
import styles from './TimeSlotGrid.module.css'

export default function TimeSlotGrid({ slots, selected, onSelect }) {
  const morning = slots.filter((slot) => getCasablancaHour(slot.start_at) < 12)
  const afternoon = slots.filter((slot) => getCasablancaHour(slot.start_at) >= 12)

  if (!slots.length) {
    return (
      <div className={styles.empty}>
        <Clock3 size={19} />
        <span>Aucun créneau disponible pour cette date. Essayez un autre jour.</span>
      </div>
    )
  }

  return (
    <div className={styles.groups}>
      {[
        ['Matin', morning],
        ['Après-midi', afternoon],
      ].map(([label, group]) => group.length > 0 && (
        <section className={styles.group} key={label}>
          <h3>{label}</h3>
          <div className={styles.grid}>
            {group.map((slot) => (
              <button
                key={slot.start_at}
                type="button"
                aria-pressed={selected?.start_at === slot.start_at}
                className={`${styles.slot} ${selected?.start_at === slot.start_at ? styles.selected : ''}`}
                onClick={() => onSelect(slot)}
              >
                {formatCasablancaTime(slot.start_at)}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
