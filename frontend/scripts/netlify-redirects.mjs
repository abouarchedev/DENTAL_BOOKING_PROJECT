import { writeFile } from 'node:fs/promises'

const origin = process.env.RAILWAY_API_ORIGIN?.trim()
const preview = process.env.CONTEXT === 'deploy-preview'

if (!origin && !preview) {
  throw new Error('Set RAILWAY_API_ORIGIN to the HTTPS origin of the Laravel service.')
}

const backend = origin ? new URL(origin) : null

if (backend && (backend.protocol !== 'https:' || backend.href !== `${backend.origin}/` || backend.username || backend.password)) {
  throw new Error('RAILWAY_API_ORIGIN must contain only the HTTPS origin of the Laravel service.')
}

if (process.env.VITE_API_URL && process.env.VITE_API_URL !== '/api') {
  throw new Error('Netlify deploys must use the same-origin /api proxy.')
}

const backendRules = backend ? [
  `/api/* ${backend.origin}/api/:splat 200!`,
  `/sanctum/* ${backend.origin}/sanctum/:splat 200!`,
] : [
  '/api/* /preview-api-unavailable.json 404!',
  '/sanctum/* /preview-api-unavailable.json 404!',
]

if (!backend) {
  console.warn('Deploy Preview has no RAILWAY_API_ORIGIN. API requests are unavailable in this preview.')
  await writeFile('dist/preview-api-unavailable.json', JSON.stringify({
    message: 'Le serveur de réservation n’est pas configuré pour cet aperçu.',
  }))
}

await writeFile('dist/_redirects', [
  ...backendRules,
  '/* /index.html 200',
  '',
].join('\n'))
