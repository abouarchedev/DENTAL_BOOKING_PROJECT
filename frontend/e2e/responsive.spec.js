import { expect, test } from '@playwright/test'

const widths = [320, 390, 768, 1024, 1440]

async function verifyWidths(page, paths) {
  for (const path of paths) {
    await page.goto(path, { waitUntil: 'domcontentloaded' })
    await expect(page.locator('main').first()).toBeVisible()
    await page.waitForLoadState('networkidle')
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 })
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth),
        { message: `${path} at ${width}px` }).toBeLessThanOrEqual(width)
    }
  }
}

test('public and authentication pages fit phone, tablet and desktop widths', async ({ page }) => {
  test.setTimeout(180000)
  await verifyWidths(page, [
    '/', '/soins', '/soins/1', '/dentistes', '/dentistes/1', '/cabinet',
    '/contact', '/confidentialite', '/conditions', '/booking', '/lookup',
    '/booking-confirmation', '/login', '/register', '/forgot-password',
    '/reset-password', '/unauthorized', '/page-inconnue',
  ])
})

test('staff workspace pages fit phone, tablet and desktop widths', async ({ page }) => {
  test.setTimeout(180000)
  await page.goto('/login')
  await page.getByLabel('Email').fill('admin@example.test')
  await page.getByLabel('Mot de passe').fill(process.env.DENTAL_E2E_PASSWORD)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/admin$/)
  await verifyWidths(page, [
    '/admin', '/admin/appointments', '/admin/appointment-requests',
    '/admin/patients', '/admin/services', '/admin/schedule-settings',
    '/admin/users', '/admin/planning', '/profile',
  ])
  await page.goto('/admin/appointments')
  await page.setViewportSize({ width: 320, height: 900 })
  await expect(page.getByRole('search')).toBeVisible()
  await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
  await expect(page.getByRole('navigation', { name: 'Navigation du cabinet' }).getByRole('link', { name: 'Comptes' })).toBeVisible()
})
