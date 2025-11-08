# Update all port references from 3002 to 3003

$files = @(
    "API_DOCUMENTATION.md",
    "README.md", 
    "USAGE_GUIDE.md",
    "test-api.ps1",
    "test-promo.ps1", 
    "get-token.ps1",
    "public/chat-test.html"
)

foreach ($file in $files) {
    if (Test-Path $file) {
        Write-Host "Updating $file..." -ForegroundColor Yellow
        (Get-Content $file) -replace 'localhost:3002', 'localhost:3003' | Set-Content $file
        Write-Host "✅ Updated $file" -ForegroundColor Green
    } else {
        Write-Host "❌ File not found: $file" -ForegroundColor Red
    }
}

Write-Host "`n🎉 All files updated to use port 3003!" -ForegroundColor Green