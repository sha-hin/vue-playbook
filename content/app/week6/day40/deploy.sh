#!/usr/bin/env bash
# Deploys a new version on the server, run from the app's folder once the new code is in place.
# Any failing step stops the script, and the app stays in maintenance mode until it is fixed.
set -euo pipefail

php artisan down --retry=15

composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader
npm ci
npm run build:ssr

php artisan migrate --force
php artisan optimize
php artisan queue:restart

# The SSR server keeps the old bundle in memory. Stopping it lets the process manager start it again
# with the new one.
php artisan inertia:stop-ssr

php artisan up
