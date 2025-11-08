# Test API Script for Debt Cancellation Backend

$baseUrl = "http://localhost:3003/api"

Write-Host "🧪 Testing Debt Cancellation Backend API" -ForegroundColor Green
Write-Host "Base URL: $baseUrl" -ForegroundColor Yellow

# Test 1: Login Agent
Write-Host "`n1. Testing Agent Login..." -ForegroundColor Cyan
$loginData = @{
    email = "test@gmail.com"
    password = "qwerty"
} | ConvertTo-Json

try {
    $loginResponse = Invoke-RestMethod -Uri "$baseUrl/auth/login" -Method POST -Body $loginData -ContentType "application/json"
    Write-Host "✅ Login successful!" -ForegroundColor Green
    Write-Host "Agent: $($loginResponse.data.agent.name) ($($loginResponse.data.agent.email))" -ForegroundColor White
    $token = $loginResponse.data.token
    Write-Host "Token: $($token.Substring(0, 20))..." -ForegroundColor Gray
} catch {
    Write-Host "❌ Login failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Test 2: Get Agent Info
Write-Host "`n2. Testing Get Agent Info..." -ForegroundColor Cyan
$headers = @{
    "Authorization" = "Bearer $token"
    "Content-Type" = "application/json"
}

try {
    $agentInfo = Invoke-RestMethod -Uri "$baseUrl/auth/me" -Method GET -Headers $headers
    Write-Host "✅ Agent info retrieved!" -ForegroundColor Green
    Write-Host "Name: $($agentInfo.data.name)" -ForegroundColor White
    Write-Host "Role: $($agentInfo.data.role)" -ForegroundColor White
} catch {
    Write-Host "❌ Get agent info failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 3: Create Order
Write-Host "`n3. Testing Create Order..." -ForegroundColor Cyan
$orderData = @{
    email = "customer@example.com"
    amount = 100.00
    promoCode = "WELCOME10"
} | ConvertTo-Json

try {
    $orderResponse = Invoke-RestMethod -Uri "$baseUrl/orders" -Method POST -Body $orderData -ContentType "application/json"
    Write-Host "✅ Order created!" -ForegroundColor Green
    Write-Host "Order ID: $($orderResponse.data.id)" -ForegroundColor White
    Write-Host "Final Amount: $($orderResponse.data.finalAmount)" -ForegroundColor White
    $orderId = $orderResponse.data.id
} catch {
    Write-Host "❌ Create order failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 4: Validate Promo Code
Write-Host "`n4. Testing Promo Code Validation..." -ForegroundColor Cyan
$promoData = @{
    code = "WELCOME10"
} | ConvertTo-Json

try {
    $promoResponse = Invoke-RestMethod -Uri "$baseUrl/promo/validate" -Method POST -Body $promoData -ContentType "application/json"
    Write-Host "✅ Promo code validated!" -ForegroundColor Green
    Write-Host "Valid: $($promoResponse.data.isValid)" -ForegroundColor White
    Write-Host "Discount: $($promoResponse.data.discount)%" -ForegroundColor White
} catch {
    Write-Host "❌ Promo validation failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 5: Search Orders (requires auth)
Write-Host "`n5. Testing Search Orders..." -ForegroundColor Cyan
try {
    $searchResponse = Invoke-RestMethod -Uri "$baseUrl/orders?limit=5" -Method GET -Headers $headers
    Write-Host "✅ Orders search successful!" -ForegroundColor Green
    Write-Host "Total orders: $($searchResponse.pagination.total)" -ForegroundColor White
} catch {
    Write-Host "❌ Search orders failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 6: Add Support Message
if ($orderId) {
    Write-Host "`n6. Testing Add Support Message..." -ForegroundColor Cyan
    $messageData = @{
        orderId = $orderId
        message = "Тестовое сообщение от пользователя"
        isFromUser = $true
    } | ConvertTo-Json

    try {
        $messageResponse = Invoke-RestMethod -Uri "$baseUrl/support/messages" -Method POST -Body $messageData -Headers $headers
        Write-Host "✅ Support message added!" -ForegroundColor Green
    } catch {
        Write-Host "❌ Add support message failed: $($_.Exception.Message)" -ForegroundColor Red
    }

    # Test 7: Get Order with Messages
    Write-Host "`n7. Testing Get Order with Messages..." -ForegroundColor Cyan
    try {
        $orderWithMessages = Invoke-RestMethod -Uri "$baseUrl/support/orders/$orderId" -Method GET -Headers $headers
        Write-Host "✅ Order with messages retrieved!" -ForegroundColor Green
        Write-Host "Messages count: $($orderWithMessages.data.messages.Count)" -ForegroundColor White
    } catch {
        Write-Host "❌ Get order with messages failed: $($_.Exception.Message)" -ForegroundColor Red
    }
}

# Test 8: Get Order Stats
Write-Host "`n8. Testing Get Order Statistics..." -ForegroundColor Cyan
try {
    $statsResponse = Invoke-RestMethod -Uri "$baseUrl/orders/admin/stats" -Method GET -Headers $headers
    Write-Host "✅ Order statistics retrieved!" -ForegroundColor Green
    Write-Host "Total Orders: $($statsResponse.data.totalOrders)" -ForegroundColor White
    Write-Host "Total Revenue: $($statsResponse.data.totalRevenue)" -ForegroundColor White
} catch {
    Write-Host "❌ Get order stats failed: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`n🎉 API Testing Complete!" -ForegroundColor Green
Write-Host "📚 API Documentation: http://localhost:3003/api-docs" -ForegroundColor Yellow
Write-Host "💬 WebSocket Chat Test: http://localhost:3003/chat-test.html" -ForegroundColor Yellow
