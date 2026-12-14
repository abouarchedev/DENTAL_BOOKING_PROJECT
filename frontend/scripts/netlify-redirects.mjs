import { writeFile } from 'node:fs/promises'

const backend = new URL(process.env.RAILWAY_API_ORIGIN)

if (backend.protocol !== 'https:' || backend.href !== `${backend.origin}/`) {
  throw new Error('RAILWAY_API_ORIGIN must contain only the HTTPS origin of the Laravel service.')
}

if (process.env.VITE_API_URL && process.env.VITE_API_URL !== '/api') {
  throw new Error('Netlify deploys must use the same-origin /api proxy.')
}

await writeFile('dist/_redirects', [
  `/api/* ${backend.origin}/api/:splat 200!`,
  `/sanctum/* ${backend.origin}/sanctum/:splat 200!`,
  '/* /index.html 200',
  '',
].join('\n'))
