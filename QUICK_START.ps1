#!/bin/bash
# Quick Start Script - Run in PowerShell
# cd d:\Desktop\Krishi Sahayak Kendra\

# Step 1: Install dependencies (already done)
# npm install

# Step 2: Test external API
Write-Host "Testing external API..." -ForegroundColor Green
node test-api.mjs

# Step 3: Start backend
Write-Host "`nStarting backend server..." -ForegroundColor Green
Write-Host "Run in Terminal 1: npm run dev:server" -ForegroundColor Yellow
Write-Host "Keep it running!" -ForegroundColor Yellow

# Step 4: Start frontend
Write-Host "`nStarting frontend (Vite) in Terminal 2:" -ForegroundColor Green
Write-Host "Run in Terminal 2: npm run dev" -ForegroundColor Yellow

# Step 5: Test the endpoint
Write-Host "`nTesting /api/market-snapshot endpoint..." -ForegroundColor Green
Start-Sleep -Seconds 3

$response = Invoke-WebRequest -Uri "http://localhost:8787/api/market-snapshot" `
  -Method POST `
  -Headers @{"Content-Type"="application/json"} `
  -Body '{"lang":"en","region":"India"}' `
  -ErrorAction SilentlyContinue

if ($response.StatusCode -eq 200) {
    Write-Host "✓ Backend API is working!" -ForegroundColor Green
    $data = $response.Content | ConvertFrom-Json
    Write-Host "Response: " -ForegroundColor Green
    Write-Host ($data | ConvertTo-Json -Depth 2) -ForegroundColor Cyan
} else {
    Write-Host "✗ Backend API failed" -ForegroundColor Red
    Write-Host "Make sure backend is running: npm run dev:server" -ForegroundColor Yellow
}

Write-Host "`nOpen browser at: http://localhost:5173/" -ForegroundColor Green
