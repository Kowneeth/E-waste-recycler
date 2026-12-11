# E-waste-recycler

## Database configuration

The Spring Boot app reads its database settings from environment variables. Set
`DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` in your local environment or deployment
platform's secret/environment-variable settings. Do not commit credentials to Git.

For local development in PowerShell:

```powershell
$env:DB_URL = "jdbc:mysql://<your-database-host>:4000/test?sslMode=VERIFY_IDENTITY"
$env:DB_USERNAME = "<your-database-username>"
$env:DB_PASSWORD = "<your-database-password>"
Set-Location ".\E-Waste Recyeler\demo"
.\mvnw.cmd spring-boot:run
```

## Deploy to Vercel

Set the Vercel project Root Directory to `E-Waste Recyeler/demo`. The Vercel
Docker build uses `Dockerfile.vercel`. Configure `DB_URL`, `DB_USERNAME`,
`DB_PASSWORD`, and `PORT` (`80`) in Vercel's Environment Variables. The database
must be reachable from Vercel.
