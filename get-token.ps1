# Get JWT Token for Agent

$baseUrl = "http://localhost:3003/api"

$loginData = @{
    email = "test@gmail.com"
    password = "qwerty"
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$baseUrl/auth/login" -Method POST -Body $loginData -ContentType "application/json"
    Write-Host "🔑 JWT Token for Agent:" -ForegroundColor Green
    Write-Host $response.data.token -ForegroundColor Yellow
    Write-Host "`n📋 Copy this token to use in WebSocket chat test:" -ForegroundColor Cyan
    Write-Host "http://localhost:3003/chat-test.html" -ForegroundColor Blue
} catch {
    Write-Host "❌ Login failed: $($_.Exception.Message)" -ForegroundColor Red
}
