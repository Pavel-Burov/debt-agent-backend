# Test Promo Code

$baseUrl = "http://localhost:3003/api"

Write-Host "🎫 Testing Promo Codes" -ForegroundColor Green

# Test different promo codes
$promoCodes = @("WELCOME10", "SAVE50", "FIRST20", "VIP25", "INVALID")

foreach ($code in $promoCodes) {
    Write-Host "`nTesting promo code: $code" -ForegroundColor Cyan
    
    $promoData = @{
        code = $code
    } | ConvertTo-Json

    try {
        $response = Invoke-RestMethod -Uri "$baseUrl/promo/validate" -Method POST -Body $promoData -ContentType "application/json"
        
        if ($response.data.isValid) {
            Write-Host "✅ Valid - Discount: $($response.data.discount)% ($($response.data.discountType))" -ForegroundColor Green
        } else {
            Write-Host "❌ Invalid - $($response.data.message)" -ForegroundColor Red
        }
    } catch {
        Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
    }
}

# Test creating order with valid promo
Write-Host "`n📦 Testing Order Creation with Promo Code" -ForegroundColor Cyan

$orderData = @{
    email = "promo-test@example.com"
    amount = 100.00
    promoCode = "WELCOME10"
} | ConvertTo-Json

try {
    $orderResponse = Invoke-RestMethod -Uri "$baseUrl/orders" -Method POST -Body $orderData -ContentType "application/json"
    Write-Host "✅ Order created with promo!" -ForegroundColor Green
    Write-Host "Original Amount: $($orderResponse.data.amount)" -ForegroundColor White
    Write-Host "Discount: $($orderResponse.data.discount)" -ForegroundColor White
    Write-Host "Final Amount: $($orderResponse.data.finalAmount)" -ForegroundColor White
    Write-Host "Promo Code: $($orderResponse.data.promoCode)" -ForegroundColor White
} catch {
    Write-Host "❌ Order creation failed: $($_.Exception.Message)" -ForegroundColor Red
}
