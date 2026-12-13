const categories = [
  'Consultation et prévention', 'Soins conservateurs', 'Endodontie', 'Soins des gencives',
  'Chirurgie buccale', 'Prothèses et implants', 'Orthodontie et gouttières', 'Soins pour enfants',
  'Esthétique du sourire', 'Urgences dentaires',
]

const price = new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' })

export function serviceCategory(service) {
  return service.category?.trim() || 'Autres soins'
}

export function groupServices(services) {
  const groups = new Map()
  for (const service of services) {
    const category = serviceCategory(service)
    if (!groups.has(category)) groups.set(category, [])
    groups.get(category).push(service)
  }
  const order = [...categories, ...[...groups.keys()].filter((name) => !categories.includes(name))]
  return order.filter((name) => groups.has(name)).map((name) => ({ name, services: groups.get(name) }))
}

export function formatServicePrice(amount) {
  return price.format(amount)
}
