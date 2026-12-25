# Synchronise les assets publics depuis le kit d'identité Marty (brand-kit/).
# Usage : powershell -NoProfile -ExecutionPolicy Bypass -File scripts/generate-assets.ps1

$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$kit = Join-Path $root "brand-kit"
$icons = Join-Path $root "public\icons"
$public = Join-Path $root "public"
$app = Join-Path $root "app"
New-Item -ItemType Directory -Force -Path $icons | Out-Null

Copy-Item -LiteralPath (Join-Path $kit "01-logos\marty-vtc-logo-horizontal.svg") -Destination (Join-Path $public "logo.svg") -Force
Copy-Item -LiteralPath (Join-Path $kit "01-logos\marty-favicon.svg") -Destination (Join-Path $icons "icon.svg") -Force
Copy-Item -LiteralPath (Join-Path $kit "02-icons\marty-vtc-og-image-1200x630.png") -Destination (Join-Path $public "og.png") -Force
Copy-Item -LiteralPath (Join-Path $kit "02-icons\marty-app-icon-maskable-512.png") -Destination (Join-Path $icons "maskable-512.png") -Force
Copy-Item -LiteralPath (Join-Path $kit "02-icons\marty-apple-touch-icon-180.png") -Destination (Join-Path $icons "apple-touch-icon.png") -Force
Copy-Item -LiteralPath (Join-Path $kit "02-icons\marty-favicon-32.png") -Destination (Join-Path $app "icon.png") -Force
Copy-Item -LiteralPath (Join-Path $kit "02-icons\marty-favicon.ico") -Destination (Join-Path $app "favicon.ico") -Force
Copy-Item -LiteralPath (Join-Path $kit "02-icons\marty-app-icon-maskable-192.png") -Destination (Join-Path $icons "maskable-192.png") -Force
Copy-Item -LiteralPath (Join-Path $kit "02-icons\marty-vtc-logo-email-376x64.png") -Destination (Join-Path $icons "logo-email.png") -Force

foreach ($size in @(192, 512)) {
  Copy-Item -LiteralPath (Join-Path $kit "02-icons\marty-icon-$size.png") -Destination (Join-Path $icons "icon-$size.png") -Force
}

Write-Output "Assets synchronisés depuis brand-kit/."
