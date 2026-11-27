# Script para empaquetar el código fuente para auditoría con Claude
$ErrorActionPreference = "Stop"

$projectRoot = "d:\Proyectos Impulso\LumoStudy-Final"
$destZip = Join-Path $projectRoot "auditoria_para_claude.zip"
$tempDir = Join-Path $env:TEMP ("lumostudy_audit_" + [System.Guid]::NewGuid().ToString().Substring(0,8))

if (Test-Path $destZip) {
    Remove-Item $destZip -Force
}

if (Test-Path $tempDir) {
    Remove-Item $tempDir -Recurse -Force
}
New-Item -ItemType Directory -Path $tempDir -Force | Out-Null

$includeDirs = @('src', 'server', 'supabase', 'scripts', 'PLANES_ANTIGRAVITY', 'REVISIONES_CODEX')
$includeFiles = @('package.json', 'tsconfig.json', 'vite.config.ts', 'server.ts', 'index.html', 'metadata.json', 'FLUJO_PERMANENTE_ANTIGRAVITY.md', 'FLUJO_PERMANENTE_CODEX.md')

Write-Host "Copiando carpetas clave..."
foreach ($dirName in $includeDirs) {
    $srcDirPath = Join-Path $projectRoot $dirName
    if (Test-Path $srcDirPath) {
        $files = Get-ChildItem -Path $srcDirPath -Recurse -File | Where-Object {
            $_.FullName -notmatch '\\node_modules\\|\\dist\\|\\\.cache\\|\\\.git\\|\\\.temp\\|\.temp' -and
            $_.Extension -notmatch '\.(png|jpg|jpeg|gif|webp|ico|svg|bmp|exe|dll)$'
        }
        foreach ($f in $files) {
            $relPath = $f.FullName.Substring($projectRoot.Length + 1)
            $targetPath = Join-Path $tempDir $relPath
            $targetParent = Split-Path $targetPath -Parent
            if (-not (Test-Path $targetParent)) {
                New-Item -ItemType Directory -Path $targetParent -Force | Out-Null
            }
            Copy-Item -Path $f.FullName -Destination $targetPath -Force
        }
    }
}

Write-Host "Copiando archivos raíz..."
foreach ($fileName in $includeFiles) {
    $filePath = Join-Path $projectRoot $fileName
    if (Test-Path $filePath) {
        Copy-Item -Path $filePath -Destination (Join-Path $tempDir $fileName) -Force
    }
}

Write-Host "Comprimiendo archivo ZIP..."
Compress-Archive -Path (Join-Path $tempDir "*") -DestinationPath $destZip -Force

# Limpiar temporal
Remove-Item -Path $tempDir -Recurse -Force

$zipInfo = Get-Item $destZip
Write-Host "=========================================="
Write-Host "ZIP CREADO EXITOSAMENTE:"
Write-Host "Ruta: $($zipInfo.FullName)"
Write-Host "Tamaño: $([math]::Round($zipInfo.Length / 1KB, 2)) KB ($([math]::Round($zipInfo.Length / 1MB, 2)) MB)"
Write-Host "=========================================="
