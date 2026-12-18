import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'

const screenshots = fileURLToPath(new URL('../../docs/screenshots/', import.meta.url))

async function capture(page, name) {
  if (process.env.DENTAL_CAPTURE_SCREENSHOTS !== '1') return
  await mkdir(screenshots, { recursive: true })
  await page.screenshot({ path: `${screenshots}/${name}.jpg`, fullPage: true, quality: 80 })
}

async function verifyBookingWidths(page) {
  const original = page.viewportSize()
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  if (original) await page.setViewportSize(original)
}

test('public navigation and responsive homepage', async ({ page }) => {
  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 950 })
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('heading', { name: /Le soin commence/ })).toBeVisible()
    await expect(page.locator('#hero-service option').nth(1)).toBeAttached()
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    if (width === 390 || width === 1440) {
      const featured = page.getByRole('heading', { name: 'Les soins du cabinet' })
      await featured.scrollIntoViewIfNeeded()
      await expect(page.getByRole('heading', { name: 'Consultation dentaire', exact: true })).toBeVisible()
      await page.evaluate(() => window.scrollTo(0, 0))
    }
    if (width === 390) {
      await capture(page, 'homepage-mobile')
      await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
      await expect(page.getByRole('navigation', { name: 'Navigation mobile' }).getByRole('link', { name: 'Nos soins' })).toBeVisible()
    }
    if (width === 1440) await capture(page, 'homepage-desktop')
  }
  await page.goto('/soins')
  await expect(page.getByRole('heading', { name: 'Consultation dentaire', exact: true })).toBeVisible()
  await capture(page, 'services')
  await page.goto('/page-inconnue')
  await expect(page.getByRole('heading', { name: 'Page introuvable' })).toBeVisible()
})

test('guest can confirm a booking directly from the homepage', async ({ page }) => {
  await page.goto('/')
  const form = page.getByRole('form', { name: 'Prendre rendez-vous' })
  await expect(form.getByLabel('Téléphone')).toBeVisible()
  await form.getByLabel('Soin souhaité').selectOption({ label: 'Consultation dentaire' })
  await form.getByRole('combobox', { name: 'Dentiste', exact: true }).selectOption({ index: 1 })
  const date = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date(Date.now() + 3 * 86400000))
  await form.getByLabel('Date du rendez-vous').fill(date)
  await form.getByRole('combobox', { name: 'Heure', exact: true }).selectOption({ index: 1 })
  await form.getByLabel('Prénom').fill('Aya')
  await form.getByLabel('Nom', { exact: true }).fill('Démo')
  await form.getByLabel('Téléphone').fill('+212612345679')
  await form.getByRole('button', { name: 'Confirmer le rendez-vous' }).click()
  await expect(page).toHaveURL(/\/booking-confirmation$/)
  await expect(page.getByRole('heading', { name: 'Votre rendez-vous est réservé.' })).toBeVisible()
  await verifyBookingWidths(page)
})

test('patient registers, books and views the appointment after signing in again', async ({ page }) => {
  const password = process.env.DENTAL_E2E_PASSWORD
  const email = 'samira.demo@example.test'
  const phone = '+212612345678'
  await page.goto('/patient')
  await expect(page).toHaveURL(/\/login$/)
  await capture(page, 'login')
  await page.getByRole('link', { name: 'Créer un compte patient' }).click()
  await page.getByLabel('Prénom').fill('Samira')
  await page.getByLabel('Nom', { exact: true }).fill('Démo')
  await page.getByLabel('Téléphone').fill(phone)
  await page.getByLabel('Adresse e-mail').fill(email)
  await page.getByLabel('Mot de passe', { exact: true }).fill(password)
  await page.getByLabel('Confirmer le mot de passe').fill(password)
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page).toHaveURL(/\/patient$/)
  await expect(page.getByText('Vous n’avez aucun rendez-vous.')).toBeVisible()

  await page.getByRole('link', { name: 'Réserver un rendez-vous' }).click()
  await page.getByRole('button', { name: /^Consultation dentaire .*30 min/ }).click()
  await capture(page, 'booking')
  const next = page.getByRole('button', { name: 'Continuer' })
  await next.click()
  const date = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date(Date.now() + 2 * 86400000))
  await page.getByLabel('Date du rendez-vous').fill(date)
  await next.click()
  await page.getByRole('button', { name: /09:00|09 h 00/ }).first().click()
  await next.click()
  await page.getByLabel('Prénom').fill('Samira')
  await page.getByLabel('Nom', { exact: true }).fill('Démo')
  await page.getByLabel('Téléphone').fill(phone)
  await page.getByRole('button', { name: 'Confirmer ma réservation' }).click()
  await expect(page).toHaveURL(/\/booking-confirmation$/)

  await page.goto('/patient')
  await expect(page.getByText('Consultation dentaire', { exact: true })).toBeVisible()
  await verifyBookingWidths(page)
  await capture(page, 'patient-dashboard')
  await page.getByRole('button', { name: 'Se déconnecter' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mot de passe').fill(password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page.getByText('Consultation dentaire', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Demander un report' }).click()
  await page.getByLabel('Date du rendez-vous').fill(date)
  await page.getByRole('button', { name: /10:00|10 h 00/ }).first().click()
  await page.getByRole('button', { name: 'Envoyer la demande' }).click()
  await expect(page.getByText('Demande en cours de traitement')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Demande en cours de traitement')).toBeVisible()
  await page.goto('/admin')
  await expect(page.getByRole('heading', { name: 'Accès non autorisé' })).toBeVisible()
})

test('dentist signs in and opens the staff calendar', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Email').fill('dentist@example.test')
  await page.getByLabel('Mot de passe').fill(process.env.DENTAL_E2E_PASSWORD)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page.getByRole('heading', { name: 'Bonjour, bienvenue.' })).toBeVisible()
  await capture(page, 'dentist-dashboard')
  await page.goto('/admin/planning')
  await expect(page.getByRole('heading', { name: /Planning (hebdomadaire|du jour)/ })).toBeVisible()
  await capture(page, 'appointment-calendar')
})

test('administrator filters staff accounts and suspends a secretary account', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Email').fill('admin@example.test')
  await page.getByLabel('Mot de passe').fill(process.env.DENTAL_E2E_PASSWORD)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page.getByText('Comptes actifs', { exact: true })).toBeVisible()
  await capture(page, 'admin-dashboard')
  await page.getByRole('link', { name: 'Comptes', exact: true }).click()
  await page.getByLabel('Rôle').selectOption('secretary')
  await page.getByRole('button', { name: 'Rechercher' }).click()
  await expect(page.getByText('Accueil Démo', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Désactiver', exact: true }).click()
  await page.getByRole('button', { name: 'Confirmer', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Réactiver', exact: true })).toBeVisible()
})
