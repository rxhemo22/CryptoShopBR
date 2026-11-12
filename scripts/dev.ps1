# CryptoThreads Development Launcher
# Starts the backend API and frontend dev server in separate PowerShell windows.

Write-Host "🚀 Starting CryptoThreads development environment..." -ForegroundColor Cyan

$storeRoot = Split-Path -Parent $PSScriptRoot

# Start backend in a new window
Start-Process powershell -ArgumentList @(
  "-NoExit",
  "-Command",
  "cd '$storeRoot\server'; Write-Host '🔵 Backend starting...' -ForegroundColor Blue; npm run dev"
) -WindowStyle Normal

Start-Sleep -Seconds 2

# Start frontend in a new window
Start-Process powershell -ArgumentList @(
  "-NoExit",
  "-Command",
  "cd '$storeRoot\front'; Write-Host '🟢 Frontend starting...' -ForegroundColor Green; npm run dev"
) -WindowStyle Normal

Write-Host ""
Write-Host "✅ Development servers launched!" -ForegroundColor Green
Write-Host "   📡 Backend API: http://localhost:3001" -ForegroundColor Yellow
Write-Host "   🌐 Frontend:    http://localhost:5173" -ForegroundColor Yellow
Write-Host "   🏥 Health:      http://localhost:3001/api/health" -ForegroundColor Yellow
Write-Host ""
Write-Host "Press Ctrl+C in each window to stop the servers." -ForegroundColor Gray
