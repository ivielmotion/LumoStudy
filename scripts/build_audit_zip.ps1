$ErrorActionPreference = 'Stop'

$projectRoot = 'd:\Proyectos Impulso\LumoStudy-Final'
$zipPath = Join-Path $projectRoot 'AUDITORIA_FUNCIONAL_LUMOSTUDY.zip'
$zipLegacyPath = Join-Path $projectRoot 'AUDITORIA_LUMOSTUDY_COMPLETA.zip'

if (Test-Path $zipPath) {
    Remove-Item $zipPath -Force
}
if (Test-Path $zipLegacyPath) {
    Remove-Item $zipLegacyPath -Force
}

$tempDir = Join-Path $env:TEMP ('lumostudy_audit_' + [System.Guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $tempDir -Force | Out-Null

$itemsToCopy = @(
    'src',
    'server',
    'PLANES_ANTIGRAVITY',
    'REVISIONES_CODEX',
    'assets',
    'scripts',
    'FLUJO_DEL_NUEVO_CEREBRO_Y_AUDITORIA.md',
    'LUMOSTUDY_MAPA_TECNICO.md',
    'GUIA_AUDITORIA_FUNCIONAL_Y_DATOS.md',
    'PROMPT_AUDITORIA_FUNCIONAL_5_IAS.md',
    'MAPA_FLUJO_DATOS_Y_AUDITORIA.md',
    'PROMPT_MAESTRO_5_IAS.md',
    '.env.audit',
    '.env.example',
    'FLUJO_PERMANENTE_ANTIGRAVITY.md',
    'FLUJO_PERMANENTE_CODEX.md',
    'index.html',
    'metadata.json',
    'package.json',
    'server.ts',
    'tsconfig.json',
    'vite.config.ts'
)

foreach ($item in $itemsToCopy) {
    $srcPath = Join-Path $projectRoot $item
    if (Test-Path $srcPath) {
        $destPath = Join-Path $tempDir $item
        Copy-Item -Path $srcPath -Destination $destPath -Recurse -Force
    }
}

# Copy Conocimiento excluding .zip files
$conocimientoDest = Join-Path $tempDir 'Conocimiento'
New-Item -ItemType Directory -Path $conocimientoDest -Force | Out-Null
Get-ChildItem -Path (Join-Path $projectRoot 'Conocimiento') -Exclude '*.zip' | Copy-Item -Destination $conocimientoDest -Recurse -Force

# Copy Supabase excluding .temp
$supabaseDest = Join-Path $tempDir 'supabase'
New-Item -ItemType Directory -Path $supabaseDest -Force | Out-Null
Get-ChildItem -Path (Join-Path $projectRoot 'supabase') -Exclude '.temp' | Copy-Item -Destination $supabaseDest -Recurse -Force

# Compress into zip
Compress-Archive -Path (Join-Path $tempDir '*') -DestinationPath $zipPath -CompressionLevel Optimal
Copy-Item -Path $zipPath -Destination $zipLegacyPath -Force

# Cleanup temp
Remove-Item -Path $tempDir -Recurse -Force

$zipItem = Get-Item $zipPath
Write-Host "ZIP de Auditoria Funcional Creado con Exito:"
Write-Host "Archivo Principal: $($zipItem.FullName)"
Write-Host "Tamano: $([math]::Round($zipItem.Length / 1KB, 2)) KB"

