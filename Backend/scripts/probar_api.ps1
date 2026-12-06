# Prueba de humo de la API de BiblioSmart (Etapa 16).
# Requisitos:
#   1) Backend reiniciado desde IntelliJ con el codigo nuevo.
#   2) PostgreSQL con la migracion V4 aplicada (lo hace Flyway al arrancar).
#
# Uso desde la raiz del backend:
#   powershell -ExecutionPolicy Bypass -File .\scripts\probar_api.ps1
#
# Contra el telefono / otra maquina:
#   powershell -ExecutionPolicy Bypass -File .\scripts\probar_api.ps1 -BaseUrl "http://192.168.1.3:8080/api"

param(
    [string]$BaseUrl = 'http://localhost:8080/api',
    [string]$Usuario = 'profesor',
    [string]$Clave = 'bibliosmart123'
)

$ErrorActionPreference = 'Stop'
$script:fallos = 0

function Invoke-Api {
    param(
        [string]$Metodo,
        [string]$Ruta,
        $Cuerpo = $null,
        [string]$Token = $null
    )

    $cabeceras = @{}
    if ($Token) { $cabeceras['Authorization'] = "Bearer $Token" }

    $parametros = @{
        Uri             = "$BaseUrl$Ruta"
        Method          = $Metodo
        Headers         = $cabeceras
        UseBasicParsing = $true
        TimeoutSec      = 20
    }

    if ($null -ne $Cuerpo) {
        $parametros['Body'] = ($Cuerpo | ConvertTo-Json -Compress)
        $parametros['ContentType'] = 'application/json'
    }

    try {
        $respuesta = Invoke-WebRequest @parametros
        return [pscustomobject]@{
            Estado = [int]$respuesta.StatusCode
            Cuerpo = $respuesta.Content
            Total  = [string]$respuesta.Headers['X-Total-Count']
        }
    }
    catch {
        $respuesta = $_.Exception.Response
        $estado = -1
        $texto = ''
        if ($respuesta) {
            $estado = [int]$respuesta.StatusCode
            $texto = $_.ErrorDetails.Message
            if (-not $texto) {
                $lector = New-Object System.IO.StreamReader($respuesta.GetResponseStream())
                $texto = $lector.ReadToEnd()
            }
        } else {
            $texto = $_.Exception.Message
        }
        return [pscustomobject]@{ Estado = $estado; Cuerpo = $texto; Total = $null }
    }
}

function Comprobar {
    param([string]$Nombre, [int]$Esperado, $Resultado)
    if ($Resultado.Estado -eq $Esperado) {
        Write-Host ("[ OK  ] {0} -> {1}" -f $Nombre, $Resultado.Estado) -ForegroundColor Green
    } else {
        Write-Host ("[FALLO] {0} -> {1} (esperado {2})" -f $Nombre, $Resultado.Estado, $Esperado) -ForegroundColor Red
        if ($Resultado.Cuerpo) { Write-Host ("        " + $Resultado.Cuerpo) -ForegroundColor DarkGray }
        $script:fallos++
    }
}

function Informar {
    param([string]$Nombre, $Resultado)
    Write-Host ("[INFO ] {0} -> {1} {2}" -f $Nombre, $Resultado.Estado, $Resultado.Cuerpo) -ForegroundColor Cyan
}

Write-Host '== BiblioSmart: prueba de humo de la API ==' -ForegroundColor White
Write-Host ("Destino: {0}" -f $BaseUrl) -ForegroundColor White
$sufijo = Get-Random -Minimum 10000 -Maximum 99999

# ---------------------------------------------------------------- login
$login = Invoke-Api 'POST' '/auth/login' @{ username = $Usuario; password = $Clave }
if ($login.Estado -ne 200) {
    Write-Host 'No se pudo iniciar sesion.' -ForegroundColor Red
    Write-Host 'Revisa que el backend este reiniciado con el codigo nuevo y que la URL sea correcta.' -ForegroundColor Yellow
    Write-Host $login.Cuerpo -ForegroundColor DarkGray
    exit 1
}
Comprobar 'POST /auth/login' 200 $login
$token = ($login.Cuerpo | ConvertFrom-Json).accessToken
Write-Host ("        token de {0} caracteres" -f $token.Length) -ForegroundColor DarkGray

# ---------------------------------------------------------------- identidad
$me = Invoke-Api 'GET' '/auth/me' $null $token
Comprobar 'GET /auth/me' 200 $me
$perfil = $me.Cuerpo | ConvertFrom-Json
Write-Host ("        usuario={0} rol={1} idLector={2}" -f $perfil.username, $perfil.rol, $perfil.idLector) -ForegroundColor DarkGray

$roles = Invoke-Api 'GET' '/roles' $null $token
Comprobar 'GET /roles (definidos en V2)' 200 $roles
$listaRoles = $roles.Cuerpo | ConvertFrom-Json
Write-Host ("        roles: " + (($listaRoles | ForEach-Object { $_.nombreRol }) -join ', ')) -ForegroundColor DarkGray
$rolLector = $listaRoles | Where-Object { $_.nombreRol -eq 'LECTOR' } | Select-Object -First 1

$sinToken = Invoke-Api 'GET' '/editoriales' $null $null
Comprobar 'GET /editoriales sin token' 401 $sinToken

# ---------------------------------------------------------------- autor (CRUD)
$autor = Invoke-Api 'POST' '/autores' @{ nombre = "Autor prueba $sufijo" } $token
Comprobar 'POST /autores' 201 $autor
$idAutor = ($autor.Cuerpo | ConvertFrom-Json).id
Comprobar 'PUT /autores/{id}' 200 (Invoke-Api 'PUT' "/autores/$idAutor" @{ nombre = "Autor prueba editado $sufijo" } $token)
Comprobar 'DELETE /autores/{id}' 204 (Invoke-Api 'DELETE' "/autores/$idAutor" $null $token)

# ---------------------------------------------------------------- paginacion
$pagina = Invoke-Api 'GET' '/ejemplares?page=0&size=2' $null $token
Comprobar 'GET /ejemplares?page=0&size=2' 200 $pagina
if ($pagina.Total) {
    Write-Host ("        X-Total-Count = {0}" -f $pagina.Total) -ForegroundColor DarkGray
} else {
    Write-Host '        Falta la cabecera X-Total-Count' -ForegroundColor Yellow
    $script:fallos++
}

# ---------------------------------------------------------------- ejemplar
$libros = Invoke-Api 'GET' '/libros?page=0&size=1' $null $token
$primerLibro = ($libros.Cuerpo | ConvertFrom-Json) | Select-Object -First 1
$idLibro = if ($primerLibro) { $primerLibro.idLibro } else { $null }

if ($idLibro) {
    $ejemplar = Invoke-Api 'POST' '/ejemplares' @{ codigo = "SMOKE-$sufijo"; idLibro = $idLibro } $token
    Comprobar 'POST /ejemplares' 201 $ejemplar
    $idEjemplar = ($ejemplar.Cuerpo | ConvertFrom-Json).id
    Comprobar 'PATCH /ejemplares/{id}/estado' 200 (Invoke-Api 'PATCH' "/ejemplares/$idEjemplar/estado" @{ estado = 'BAJA' } $token)
    Comprobar 'DELETE /ejemplares/{id}' 204 (Invoke-Api 'DELETE' "/ejemplares/$idEjemplar" $null $token)

    $reserva = Invoke-Api 'POST' '/reservas/mias' @{ idLibro = $idLibro } $token
    Comprobar 'POST /reservas/mias (profesor no es lector)' 400 $reserva

    $foto = Invoke-Api 'GET' "/libros/$idLibro/foto" $null $token
    Informar 'GET /libros/{id}/foto' $foto
} else {
    Write-Host '[INFO ] No hay libros; se omiten ejemplares, reserva y foto.' -ForegroundColor Yellow
}

# ---------------------------------------------------------------- roles en accion
if ($rolLector) {
    $usuarioPrueba = "lector$sufijo"
    $creado = Invoke-Api 'POST' '/usuarios' @{
        idRol          = $rolLector.id
        nombreCompleto = "Lector Prueba $sufijo"
        username       = $usuarioPrueba
        password       = 'prueba12345'
        estado         = 'ACTIVO'
    } $token
    Comprobar 'POST /usuarios (rol LECTOR)' 201 $creado
    $idUsuario = ($creado.Cuerpo | ConvertFrom-Json).id

    $ficha = Invoke-Api 'POST' '/lectores' @{
        idUsuario      = $idUsuario
        nroLector      = "LEC-$sufijo"
        datosContacto  = "lector$sufijo@demo.local"
    } $token
    Comprobar 'POST /lectores (ficha del usuario)' 201 $ficha
    $idLector = ($ficha.Cuerpo | ConvertFrom-Json).id

    $loginLector = Invoke-Api 'POST' '/auth/login' @{ username = $usuarioPrueba; password = 'prueba12345' }
    Comprobar 'POST /auth/login (lector)' 200 $loginLector
    $tokenLector = ($loginLector.Cuerpo | ConvertFrom-Json).accessToken

    $meLector = Invoke-Api 'GET' '/auth/me' $null $tokenLector
    Comprobar 'GET /auth/me (lector)' 200 $meLector
    $perfilLector = $meLector.Cuerpo | ConvertFrom-Json
    Write-Host ("        idLector={0} rol={1}" -f $perfilLector.idLector, $perfilLector.rol) -ForegroundColor DarkGray

    Comprobar 'GET /libros con LECTOR' 200 (Invoke-Api 'GET' '/libros?page=0&size=1' $null $tokenLector)
    Comprobar 'POST /autores con LECTOR (debe ser 403)' 403 (Invoke-Api 'POST' '/autores' @{ nombre = "Prohibido $sufijo" } $tokenLector)
    Comprobar 'GET /prestamos/mios (lector)' 200 (Invoke-Api 'GET' '/prestamos/mios' $null $tokenLector)
    Comprobar 'GET /sanciones/mias (lector)' 200 (Invoke-Api 'GET' '/sanciones/mias' $null $tokenLector)

    Comprobar 'DELETE /lectores/{id} (limpieza)' 204 (Invoke-Api 'DELETE' "/lectores/$idLector" $null $token)
    Comprobar 'DELETE /usuarios/{id} (limpieza)' 204 (Invoke-Api 'DELETE' "/usuarios/$idUsuario" $null $token)
} else {
    Write-Host '[INFO ] No existe el rol LECTOR; se omiten las pruebas de permisos.' -ForegroundColor Yellow
}

# ---------------------------------------------------------------- resumen
Write-Host ''
if ($script:fallos -eq 0) {
    Write-Host 'RESULTADO: todas las comprobaciones pasaron.' -ForegroundColor Green
    exit 0
} else {
    Write-Host ("RESULTADO: {0} comprobacion(es) fallaron." -f $script:fallos) -ForegroundColor Red
    exit 1
}
