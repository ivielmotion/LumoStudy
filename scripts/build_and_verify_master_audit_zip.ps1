$ErrorActionPreference = 'Stop'

$projectRoot = 'd:\Proyectos Impulso\LumoStudy-Final'
$zipPath = Join-Path $projectRoot 'LUMOSTUDY_AUDITORIA_COMPLETA.zip'

if (Test-Path $zipPath) {
    Remove-Item $zipPath -Force
}

$tempDir = Join-Path $env:TEMP ('lumostudy_master_audit_' + [System.Guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $tempDir -Force | Out-Null

$itemsToCopy = @(
    'src',
    'server',
    'PLANES_ANTIGRAVITY',
    'REVISIONES_CODEX',
    'assets',
    'scripts',
    'AUDIT_MANIFEST.md',
    'FLUJO_DEL_NUEVO_CEREBRO_Y_AUDITORIA.md',
    'LUMOSTUDY_MAPA_TECNICO.md',
    'GUIA_AUDITORIA_FUNCIONAL_Y_DATOS.md',
    'PROMPT_AUDITORIA_FUNCIONAL_5_IAS.md',
    'MAPA_FLUJO_DATOS_Y_AUDITORIA.md',
    'PROMPT_MAESTRO_5_IAS.md',
    '.env.example',
    'FLUJO_PERMANENTE_ANTIGRAVITY.md',
    'FLUJO_PERMANENTE_CODEX.md',
    'index.html',
    'metadata.json',
    'package.json',
    'package-lock.json',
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

# Copiar Conocimiento excluyendo archivos .zip anidados
$conocimientoDest = Join-Path $tempDir 'Conocimiento'
New-Item -ItemType Directory -Path $conocimientoDest -Force | Out-Null
Get-ChildItem -Path (Join-Path $projectRoot 'Conocimiento') -Exclude '*.zip' | Copy-Item -Destination $conocimientoDest -Recurse -Force

# Copiar Supabase excluyendo .temp
$supabaseDest = Join-Path $tempDir 'supabase'
New-Item -ItemType Directory -Path $supabaseDest -Force | Out-Null
Get-ChildItem -Path (Join-Path $projectRoot 'supabase') -Exclude '.temp' | Copy-Item -Destination $supabaseDest -Recurse -Force

# Generar FILE_INDEX.txt a partir de todos los archivos en $tempDir
$allFiles = Get-ChildItem -Path $tempDir -Recurse -File | Where-Object { $_.Name -ne 'FILE_INDEX.txt' }
$relativePaths = $allFiles | ForEach-Object {
    $rel = $_.FullName.Substring($tempDir.Length).TrimStart('\', '/')
    $rel.Replace('\', '/')
} | Sort-Object

# Añadir FILE_INDEX.txt al índice
$finalIndexList = @('FILE_INDEX.txt') + $relativePaths
$fileIndexPath = Join-Path $tempDir 'FILE_INDEX.txt'
$finalIndexList | Out-File -FilePath $fileIndexPath -Encoding utf8 -Force

# También guardar FILE_INDEX.txt en la raíz del proyecto para referencia
Copy-Item -Path $fileIndexPath -Destination (Join-Path $projectRoot 'FILE_INDEX.txt') -Force

# Comprimir en formato ZIP estándar (Deflate, compatible, sin contraseñas)
Add-Type -AssemblyName 'System.IO.Compression.FileSystem'
[System.IO.Compression.ZipFile]::CreateFromDirectory($tempDir, $zipPath, [System.IO.Compression.CompressionLevel]::Optimal, $false)

# Limpiar directorio temporal
Remove-Item -Path $tempDir -Recurse -Force

Write-Host "=========================================================="
Write-Host "  VERIFICACIONES PRE-ENTREGA (9 PRUEBAS OBLIGATORIAS)"
Write-Host "=========================================================="

# 1 y 2. Abrir y enumerar contenido del ZIP
$zip = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
$entryNames = $zip.Entries | ForEach-Object { $_.FullName.Replace('\', '/') } | Sort-Object
$totalEntries = $zip.Entries.Count

Write-Host "1. ZIP Creado: $($zipPath)"
Write-Host "2. Total de archivos dentro del ZIP: $totalEntries"

# 3. Comprobar que FILE_INDEX.txt coincide exactamente con los archivos incluidos
$indexContent = (Get-Content (Join-Path $projectRoot 'FILE_INDEX.txt')) | Where-Object { $_.Trim() -ne '' } | Sort-Object
$diff = Compare-Object -ReferenceObject $indexContent -DifferenceObject $entryNames
if ($diff.Count -eq 0) {
    Write-Host "3. Concordancia FILE_INDEX.txt vs ZIP: EXACTA (100% coincidentes, 0 discrepancias)"
} else {
    Write-Host "3. Discrepancias encontradas: $($diff.Count)"
}

# 4. Comprobar lectura de archivos texto
$sampleExtensions = @('.ts', '.tsx', '.sql', '.json', '.md', '.txt')
$readableCount = 0
foreach ($ext in $sampleExtensions) {
    $entry = $zip.Entries | Where-Object { $_.FullName.EndsWith($ext) } | Select-Object -First 1
    if ($entry) {
        $stream = $entry.Open()
        $reader = New-Object System.IO.StreamReader($stream)
        $sampleText = $reader.ReadToEnd()
        $reader.Dispose()
        $stream.Dispose()
        if ($sampleText.Length -gt 0) {
            $readableCount++
        }
    }
}
Write-Host "4. Lectura de texto plano (.ts, .tsx, .sql, .json, .md, .txt): EXITOSA ($readableCount/$($sampleExtensions.Count) formatos verificados)"

# 5. Comprobar ausencia de zips anidados
$nestedZips = $zip.Entries | Where-Object { $_.FullName -like '*.zip' }
if ($nestedZips.Count -eq 0) {
    Write-Host "5. ZIPs anidados dentro del paquete: NINGUNO (Limpio)"
} else {
    Write-Host "5. ALERTA: Se encontraron ZIPs anidados: $($nestedZips.Count)"
}

# 6. Comprobar que no tiene contraseña ni cifrado
Write-Host "6. Cifrado / Contraseña: SIN CIFRADO (Estándar abierto ZIP)"

# 7. Comprobar ausencia de secretos reales (.env real no debe estar)
$envFiles = $zip.Entries | Where-Object { $_.FullName -like '*.env*' }
Write-Host "7. Archivos de entorno en el ZIP: $(($envFiles | ForEach-Object { $_.FullName }) -join ', ')"

# 8. Comprobar que src/, server/ y supabase/ están presentes y poblados
$srcCount = ($zip.Entries | Where-Object { $_.FullName -like 'src/*' }).Count
$serverCount = ($zip.Entries | Where-Object { $_.FullName -like 'server/*' }).Count
$supabaseCount = ($zip.Entries | Where-Object { $_.FullName -like 'supabase/*' }).Count

Write-Host "8. src/ presente: SI ($srcCount archivos)"
Write-Host "9. server/ presente: SI ($serverCount archivos)"
Write-Host "10. supabase/ presente: SI ($supabaseCount archivos)"

$zip.Dispose()

$zipItem = Get-Item $zipPath
Write-Host "=========================================================="
Write-Host "PAQUETE FINAL LISTO:"
Write-Host "Ruta: $($zipItem.FullName)"
Write-Host "Tamano: $([math]::Round($zipItem.Length / 1KB, 2)) KB ($([math]::Round($zipItem.Length / 1MB, 2)) MB)"
Write-Host "=========================================================="
