# Ejecutar en PowerShell DESDE la raíz del proyecto Expo.
# Uso:  powershell -ExecutionPolicy Bypass -File .\scripts\verificar_entrega.ps1
$ErrorActionPreference = 'Stop'

Write-Host 'Paso 1: revisar dependencias' -ForegroundColor Cyan
npm ls --depth=0

Write-Host 'Paso 2: validar tipos de TypeScript' -ForegroundColor Cyan
npx tsc --noEmit
if ($LASTEXITCODE -ne 0) { throw 'TypeScript no aprobó' }

Write-Host 'Paso 3: ejecutar pruebas de dominio' -ForegroundColor Cyan
npx vitest run
if ($LASTEXITCODE -ne 0) { throw 'Las pruebas no aprobaron' }

Write-Host 'Paso 4: comprobar salud de Expo' -ForegroundColor Cyan
npx expo-doctor

Write-Host 'Paso 5: revisar la URL pública de la API' -ForegroundColor Cyan
if (Test-Path '.env') {
    $url = (Get-Content '.env' | Where-Object { $_ -match '^EXPO_PUBLIC_API_URL=' }) -replace '^EXPO_PUBLIC_API_URL=', ''
    Write-Host ("EXPO_PUBLIC_API_URL = " + $url)
    if ($url -match '10\.0\.2\.2') {
        Write-Host 'Aviso: 10.0.2.2 solo funciona en el emulador; un APK en teléfono necesita IP local o HTTPS.' -ForegroundColor Yellow
    }
} else {
    Write-Host 'Aviso: no existe .env; copia .env.example y ajusta la URL.' -ForegroundColor Yellow
}

Write-Host 'Recuerda probar el emulador/teléfono y el backend manualmente.' -ForegroundColor Yellow
