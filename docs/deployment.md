# Deployment

## Railway

1. Add a MySQL service and a Laravel service from this repository. Set the Laravel root directory to `/backend`, the config file to `/backend/railway.toml`, and the public domain target port and `PORT` to `80`.
2. Set `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL` to the Laravel HTTPS origin, `LOG_CHANNEL=stderr`, `SESSION_DRIVER=database`, `SESSION_SECURE_COOKIE=true`, and `SESSION_SAME_SITE=lax`. Leave `SESSION_DOMAIN` unset for host-only cookies through Netlify. Generate `APP_KEY` with `php artisan key:generate --show` and store the value as a Railway secret.
3. Set `DB_CONNECTION=mysql` and reference the MySQL service's `MYSQLHOST`, `MYSQLPORT`, `MYSQLDATABASE`, `MYSQLUSER`, and `MYSQLPASSWORD` variables as `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, and `DB_PASSWORD` respectively. Back up an existing database before deploying.
4. Set `SANCTUM_STATEFUL_DOMAINS` to the intended Netlify hostname with no scheme and `FRONTEND_URL` to its HTTPS origin for password reset links. Configure a production mail transport using Laravel's `MAIL_*` variables. Use separate backend and database services for previews. Keep browser requests on the Netlify origin, so a cross-origin cookie policy is unnecessary.
5. Deploy and verify the Railway HTTPS `/up` endpoint and the migration logs. The pre-deploy command runs pending migrations without seeding production.
6. Use a trusted Railway shell to create the first administrator with `php artisan dental:create-admin EMAIL "NAME"`. Review existing staff accounts and approved public display names. With authorized access to the existing appointment records, verify the dentist before using `php artisan dental:assign-legacy-appointment APPOINTMENT_ID DENTIST_ID`. Unassigned historical visits remain visible to administration and reception.

## Netlify

1. Link the repository and use the root `netlify.toml`. Set `RAILWAY_API_ORIGIN` to the Laravel HTTPS origin. Leave `VITE_API_URL` unset or set it to `/api`. These values contain no credentials.
2. Deploy and open a nested route directly. Confirm that `/api/services` serves JSON, `/sanctum/csrf-cookie` sets cookies on the frontend host, and login, reload, logout and appointment creation work from the public URL.
3. Keep secrets and database access on Railway. Keep session and cache state in the database so containers can be replaced.
   Pull request previews can build without `RAILWAY_API_ORIGIN`. Those previews serve the frontend and return an explicit API error. To test booking or login in a preview, configure `RAILWAY_API_ORIGIN` for the Deploy Previews scope with a separate Laravel test service.
4. Before public launch, replace the demonstration legal copy, confirm the clinic's contact details and image rights, and verify the production mail provider with a reset-link test.

Use the [Railway build configuration](https://docs.railway.com/builds/build-configuration) and [Netlify proxy documentation](https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/) when configuring service paths and routing.
