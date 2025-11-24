param(
    [switch]$SkipMigrate,
    [switch]$NoStart,
    [switch]$VerboseOutput
)

Write-Host '[navink] Starting dev setup script'

Write-Host 'Bringing up MySQL and Redis via docker compose...'
try {
    docker compose up -d mysql redis 2>&1 | ForEach-Object { if ($VerboseOutput) { Write-Host $_ } }
    if ($LASTEXITCODE -ne 0) { throw 'docker compose failed' }
} catch {
    Write-Error "docker compose failed: $_"
    exit 1
}

Write-Host 'Waiting for MySQL to become ready (attempts: 30)...'
$ready = $false
for ($i = 0; $i -lt 30; $i++) {
    try {
        docker compose exec mysql mysqladmin ping -h localhost -uroot -prootpassword 2>$null | Out-Null
        if ($LASTEXITCODE -eq 0) { $ready = $true; break }
    } catch { }
    Start-Sleep -Seconds 2
}
if (-not $ready) {
    Write-Warning 'MySQL did not report ready within timeout. Continuing - migrations may fail.'
}

Write-Host 'Installing server dependencies and generating Prisma client...'
Push-Location server
npm install
npx prisma generate

if (-not $SkipMigrate) {
    Write-Host 'Running Prisma migrate (dev) - this may prompt for confirmation...'
    # Ensure server/.env exists with a host-reachable DATABASE_URL for Prisma when running on the host
    $envPath = Join-Path (Get-Location) '.env'
    if (-not (Test-Path $envPath)) {
        Write-Host 'Creating server/.env with DATABASE_URL and SHADOW_DATABASE_URL pointing to host MySQL (127.0.0.1)...'
        $dbUrl = "mysql://navink:navinkpassword@127.0.0.1:3306/navink_db"
        $shadow = "mysql://root:rootpassword@127.0.0.1:3306/navink_db"
        @"
DATABASE_URL=$dbUrl
SHADOW_DATABASE_URL=$shadow
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
PORT=4000
JWT_ACCESS_SECRET=changeme_access_secret
JWT_REFRESH_SECRET=changeme_refresh_secret
COOKIE_DOMAIN=localhost
"@ | Out-File -FilePath $envPath -Encoding utf8
    }
    npx prisma migrate dev --name init
}

if (-not $SkipMigrate) {
    Write-Host 'Seeding database...'
    npm run seed
} else {
    Write-Host 'Skipping database seed because migrations were skipped.'
}

if ($NoStart) {
    Write-Host '`nDev setup completed. Server was NOT started because -NoStart was passed.'
    Write-Host "To start the backend manually, run:`n  Push-Location server; npm run dev`"
    Pop-Location
    exit 0
}

Write-Host 'Starting backend dev server (npm run dev) - use Ctrl+C to stop'
try {
    # Run in foreground so you can see logs; if you prefer background, run the command in a new terminal yourself
    npm run dev
} catch {
    Write-Error "Failed to start dev server: $_"
    Pop-Location
    exit 1
}

Pop-Location

Write-Host 'Dev setup script finished'
