# Test User-Agent Implementation
# Этот скрипт тестирует передачу User-Agent в запросе visits

$baseUrl = "http://localhost:3001/api"

Write-Host "`n🧪 Тестирование передачи User-Agent в запросе visits`n" -ForegroundColor Cyan

# Тест 1: Запрос с кастомным User-Agent
Write-Host "📝 Тест 1: Отправка запроса с кастомным User-Agent..." -ForegroundColor Yellow

$headers = @{
    "Content-Type" = "application/json"
    "User-Agent" = "TestBot/1.0 (Windows NT 10.0; Testing)"
}

$body = @{
    page = "/test-page"
    referrer = "https://google.com/search?q=test"
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$baseUrl/visits/notify" -Method Post -Headers $headers -Body $body
    Write-Host "✅ Запрос успешно отправлен" -ForegroundColor Green
    Write-Host "Response: $($response | ConvertTo-Json)" -ForegroundColor Gray
} catch {
    Write-Host "❌ Ошибка: $($_.Exception.Message)" -ForegroundColor Red
}

Start-Sleep -Seconds 2

# Тест 2: Запрос без User-Agent (должен использовать "unknown")
Write-Host "`n📝 Тест 2: Отправка запроса без User-Agent (fallback на 'unknown')..." -ForegroundColor Yellow

$headersNoUA = @{
    "Content-Type" = "application/json"
}

$body2 = @{
    page = "/another-page"
    referrer = "https://example.com"
} | ConvertTo-Json

try {
    $response2 = Invoke-RestMethod -Uri "$baseUrl/visits/notify" -Method Post -Headers $headersNoUA -Body $body2
    Write-Host "✅ Запрос успешно отправлен" -ForegroundColor Green
    Write-Host "Response: $($response2 | ConvertTo-Json)" -ForegroundColor Gray
} catch {
    Write-Host "❌ Ошибка: $($_.Exception.Message)" -ForegroundColor Red
}

Start-Sleep -Seconds 2

# Тест 3: Запрос с реальным браузерным User-Agent
Write-Host "`n📝 Тест 3: Отправка запроса с браузерным User-Agent..." -ForegroundColor Yellow

$browserHeaders = @{
    "Content-Type" = "application/json"
    "User-Agent" = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
}

$body3 = @{
    page = "/pricing"
    referrer = "https://google.com"
} | ConvertTo-Json

try {
    $response3 = Invoke-RestMethod -Uri "$baseUrl/visits/notify" -Method Post -Headers $browserHeaders -Body $body3
    Write-Host "✅ Запрос успешно отправлен" -ForegroundColor Green
    Write-Host "Response: $($response3 | ConvertTo-Json)" -ForegroundColor Gray
} catch {
    Write-Host "❌ Ошибка: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`n✨ Тестирование завершено!" -ForegroundColor Cyan
Write-Host "📱 Проверьте Telegram канал (TELEGRAM_VISITS_CHAT_ID) для просмотра уведомлений с User-Agent`n" -ForegroundColor Green
