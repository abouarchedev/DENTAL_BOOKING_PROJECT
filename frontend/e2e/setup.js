import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export default function setup() {
  const cwd = fileURLToPath(new URL('../../backend/', import.meta.url))
  execFileSync('php', ['artisan', 'migrate', '--no-interaction'], { cwd, stdio: 'inherit' })
  execFileSync('php', ['artisan', 'db:seed', '--class=BrowserTestSeeder', '--no-interaction'], { cwd, stdio: 'inherit' })
}
