import { randomBytes } from 'node:crypto'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig } from '@playwright/test'

const temporary = mkdtempSync(join(tmpdir(), 'dental-e2e-'))
const database = join(temporary, 'browser.sqlite')
writeFileSync(database, '')

const backend = 'http://127.0.0.1:18080'
const frontend = 'http://127.0.0.1:15173'

Object.assign(process.env, {
  APP_ENV: 'testing',
  APP_DEBUG: 'false',
  APP_KEY: `base64:${randomBytes(32).toString('base64')}`,
  APP_URL: backend,
  FRONTEND_URL: frontend,
  APP_CONFIG_CACHE: join(temporary, 'unused-config.php'),
  DB_CONNECTION: 'sqlite',
  DB_DATABASE: database,
  DB_URL: '',
  SESSION_DRIVER: 'database',
  SESSION_DOMAIN: '',
  SESSION_SECURE_COOKIE: 'false',
  CACHE_STORE: 'array',
  MAIL_MAILER: 'array',
  SANCTUM_STATEFUL_DOMAINS: '127.0.0.1:15173',
  DENTAL_E2E_PASSWORD: process.env.DENTAL_E2E_PASSWORD || randomBytes(24).toString('hex'),
  DENTAL_DEV_API_ORIGIN: backend,
  VITE_API_URL: '/api',
})

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/setup.js',
  workers: 1,
  use: { baseURL: frontend, reducedMotion: 'reduce' },
  webServer: [
    { command: 'php artisan serve --host=127.0.0.1 --port=18080', cwd: '../backend', url: `${backend}/up` },
    { command: 'npm run dev -- --port 15173 --bypass-lock', url: frontend },
  ],
})
