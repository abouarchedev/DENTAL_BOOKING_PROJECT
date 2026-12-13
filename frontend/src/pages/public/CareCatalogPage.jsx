import CareCatalog from '../../components/booking/CareCatalog'
import styles from '../../components/booking/ServiceCatalog.module.css'

export default function CareCatalogPage() {
  return (
    <main className={styles.page}>
      <header className={styles.pageHeader}>
        <h1>Les soins du cabinet</h1>
        <p>Choisissez une catégorie pour comparer les soins, leurs durées et leurs tarifs indicatifs. Pour un traitement sur devis, le tarif affiché correspond au bilan.</p>
      </header>
      <CareCatalog />
    </main>
  )
}
