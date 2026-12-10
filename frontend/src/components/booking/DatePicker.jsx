import styles from './DatePicker.module.css'
import { getCasablancaDateKey } from '../../utils/dateHelpers'

export default function DatePicker({ value, onChange }) {
  return (
    <label className={styles.field}>
      <span>Date du rendez-vous</span>
      <input
        type="date"
        value={value}
        min={getCasablancaDateKey()}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}
