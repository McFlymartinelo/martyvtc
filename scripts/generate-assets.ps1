# Synchronise les assets publics depuis le kit d'identité Marty (brand-kit/).
# Usage : powershell -NoProfile -ExecutionPolicy Bypass -File scripts/generate-assets.ps1
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$kit = Join-Path $root "brand-kit"
$icons = Join-Path $root "public\icons"
$public = Join-Path $root "public"
$app = Join-Path $root "app"
New-Item -ItemType Directory -Force -Path $icons | Out-Null

Copy-Item -LiteralPath (Join-Path $kit "01-logos\marty-symbol.svg") -Destination (Join-Path $public "logo.svg") -Force
Copy-Item -LiteralPath (Join-Path $kit "01-logos\marty-favicon.svg") -Destination (Join-Path $icons "icon.svg") -Force
Copy-Item -LiteralPath (Join-Path $kit "02-icons\marty-og-image-1200x630.png") -Destination (Join-Path $public "og.png") -Force
Copy-Item -LiteralPath (Join-Path $kit "02-icons\marty-app-icon-maskable-512.png") -Destination (Join-Path $icons "maskable-512.png") -Force
Copy-Item -LiteralPath (Join-Path $kit "02-icons\marty-apple-touch-icon-180.png") -Destination (Join-Path $icons "apple-touch-icon.png") -Force
Copy-Item -LiteralPath (Join-Path $kit "02-icons\marty-favicon-32.png") -Destination (Join-Path $app "icon.png") -Force
$legacyFavicon = Join-Path $app "favicon.ico"
if (Test-Path $legacyFavicon) { Remove-Item -LiteralPath $legacyFavicon -Force }

$sourcePath = Join-Path $kit "02-icons\marty-app-icon-1024.png"
foreach ($size in @(192, 512)) {
  $source = [System.Drawing.Image]::FromFile((Resolve-Path $sourcePath))
  $bitmap = New-Object System.Drawing.Bitmap($size, $size)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $graphics.DrawImage($source, 0, 0, $size, $size)
  $bitmap.Save((Join-Path $icons "icon-$size.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $graphics.Dispose()
  $bitmap.Dispose()
  $source.Dispose()
}

Write-Output "Assets synchronisés depuis brand-kit/."
