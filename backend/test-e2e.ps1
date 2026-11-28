param(
    [string]$EurekaUrl = "http://localhost:8761",
    [string]$GatewayUrl = "$GatewayUrl"
)

# End-to-End API Verification for PS029 Digital Knowledge Platform
$ErrorActionPreference = "Stop"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "       PS029 End-to-End Microservice Verification        " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

function Invoke-ApiJson {
    param(
        [string]$Uri,
        [string]$Method = "Get",
        [hashtable]$Headers = @{},
        [string]$Body = $null
    )
    $params = @{
        Uri = $Uri
        Method = $Method
        Headers = $Headers
        TimeoutSec = 15
    }
    if ($Body) {
        $params.Body = $Body
        $params.ContentType = "application/json"
    }
    return Invoke-RestMethod @params
}

function Expect-HttpStatus {
    param(
        [string]$Uri,
        [string]$Method = "Get",
        [hashtable]$Headers = @{},
        [string]$Body = $null,
        [int]$ExpectedStatus
    )
    try {
        Invoke-ApiJson -Uri $Uri -Method $Method -Headers $Headers -Body $Body | Out-Null
        throw "Expected HTTP $ExpectedStatus from $Method $Uri, but request succeeded."
    } catch {
        $resp = $_.Exception.Response
        if (-not $resp) { throw }
        $actual = [int]$resp.StatusCode
        if ($actual -ne $ExpectedStatus) {
            throw "Expected HTTP $ExpectedStatus from $Method $Uri, got $actual."
        }
        return $actual
    }
}

# 0. Verify Eureka Registrations
Write-Host "`n[Step 0] Verifying Eureka Service Registry..." -ForegroundColor Yellow
$eurekaApps = (Invoke-RestMethod -Uri "$EurekaUrl/eureka/apps" -Headers @{ Accept = "application/json" } -TimeoutSec 10).applications.application.name
Write-Host "SUCCESS: Registered services: $($eurekaApps -join ', ')" -ForegroundColor Green

# 1. Login as Student
Write-Host "`n[Step 1] Authenticating as Student (student / student123)..." -ForegroundColor Yellow
$loginRes = Invoke-ApiJson -Uri "$GatewayUrl/auth/login" -Method Post -Body '{"username":"student","password":"student123"}'
$token = $loginRes.token
if (-not $token) { throw "Student login returned empty token" }
Write-Host "SUCCESS: Login OK! User=$($loginRes.username) | Role=$($loginRes.role)" -ForegroundColor Green

$headers = @{ "Authorization" = "Bearer $token" }

# 2. Get Published Content Items via API Gateway
Write-Host "`n[Step 2] Retrieving Published Content via API Gateway..." -ForegroundColor Yellow
$contents = Invoke-ApiJson -Uri "$GatewayUrl/api/content" -Method Get -Headers $headers
if ($contents.Count -lt 1) { throw "Expected seeded content items, got 0" }
Write-Host "SUCCESS: Retrieved $($contents.Count) published content items:" -ForegroundColor Green
foreach ($item in $contents) {
    $subText = if ($item.subscriptionRequired) { "Yes" } else { "No" }
    Write-Host "  -> [ID: $($item.id)] '$($item.title)' by $($item.author) | Category: $($item.category) | Access: $($item.accessLevel) | SubRequired: $subText"
}

# 3. Access Validation (Granted for free content ID 1, Denied for Admin content ID 4)
Write-Host "`n[Step 3] Checking Access Control Policy..." -ForegroundColor Yellow
$accessRes = Invoke-ApiJson -Uri "$GatewayUrl/api/access/check/1" -Method Get -Headers $headers
if ($accessRes.access -ne "GRANTED") { throw "Expected GRANTED for content 1" }
Write-Host "SUCCESS: Access Granted: $($accessRes.access) | User: $($accessRes.username) | Content: '$($accessRes.content.title)'" -ForegroundColor Green

$deniedStatus = Expect-HttpStatus -Uri "$GatewayUrl/api/access/check/4" -Method Get -Headers $headers -ExpectedStatus 403
Write-Host "SUCCESS: Admin-tier content ID 4 correctly denied to student (HTTP $deniedStatus)" -ForegroundColor Green

# 4. Record Usage Event
Write-Host "`n[Step 4] Logging Reading Session Event..." -ForegroundColor Yellow
$usageBody = '{"username":"student","contentId":1,"action":"READ_END","durationSeconds":180}'
$eventRes = Invoke-ApiJson -Uri "$GatewayUrl/api/usage/record" -Method Post -Body $usageBody -Headers $headers
if (-not $eventRes.id) { throw "Usage record creation failed" }
Write-Host "SUCCESS: Usage Event Recorded! ID=$($eventRes.id) | Action=$($eventRes.action) | Duration=$($eventRes.durationSeconds)s" -ForegroundColor Green

# 5. Retrieve Reading History
Write-Host "`n[Step 5] Querying Reading History for student..." -ForegroundColor Yellow
$history = Invoke-ApiJson -Uri "$GatewayUrl/api/usage/history" -Method Get -Headers $headers
if ($history.Count -lt 1) { throw "Expected non-empty usage history" }
Write-Host "SUCCESS: History Entries Found: $($history.Count)" -ForegroundColor Green

# 6. Retrieve Content Usage Stats
Write-Host "`n[Step 6] Querying Aggregated Statistics for Content ID 1..." -ForegroundColor Yellow
$stats = Invoke-ApiJson -Uri "$GatewayUrl/api/usage/stats/1" -Method Get -Headers $headers
if ($null -eq $stats.totalDurationSeconds -or $null -eq $stats.uniqueUsers) {
    throw "Stats payload missing totalDurationSeconds or uniqueUsers"
}
Write-Host "SUCCESS: Statistics Data: Accesses=$($stats.totalAccesses) | ReadTime=$($stats.totalDurationSeconds)s | UniqueUsers=$($stats.uniqueUsers)" -ForegroundColor Green

# 7. RBAC Enforcement Checks for Student
Write-Host "`n[Step 7] Verifying Student RBAC restrictions..." -ForegroundColor Yellow
$unauthStatus = Expect-HttpStatus -Uri "$GatewayUrl/api/content" -Method Get -ExpectedStatus 401
$createForbidden = Expect-HttpStatus -Uri "$GatewayUrl/api/content" -Method Post -Headers $headers -Body '{"title":"Blocked","category":"BOOK"}' -ExpectedStatus 403
$usersForbidden = Expect-HttpStatus -Uri "$GatewayUrl/api/users" -Method Get -Headers $headers -ExpectedStatus 403
Write-Host "SUCCESS: RBAC verified (No token=$unauthStatus, Student POST=$createForbidden, Student /api/users=$usersForbidden)" -ForegroundColor Green

# 8. Admin Login, User Directory, Content CRUD, and Summary Reports
Write-Host "`n[Step 8] Authenticating as Admin and verifying CRUD + Admin APIs..." -ForegroundColor Yellow
$adminLogin = Invoke-ApiJson -Uri "$GatewayUrl/auth/login" -Method Post -Body '{"username":"admin","password":"admin123"}'
$adminHeaders = @{ "Authorization" = "Bearer $($adminLogin.token)" }

$users = Invoke-ApiJson -Uri "$GatewayUrl/api/users" -Method Get -Headers $adminHeaders
if ($users.Count -lt 3) { throw "Expected at least 3 seeded users" }
Write-Host "SUCCESS: Admin retrieved $($users.Count) users via /api/users" -ForegroundColor Green

$created = Invoke-ApiJson -Uri "$GatewayUrl/api/content" -Method Post -Headers $adminHeaders -Body '{"title":"E2E Verification Guide","category":"RESEARCH","description":"Automated E2E test resource","publisher":"KLU Press","publicationYear":2026,"accessLevel":"STUDENT","subscriptionRequired":false}'
if ($created.author -ne "admin") { throw "Expected defaulted author 'admin', got '$($created.author)'" }
Write-Host "SUCCESS: Admin created Content ID $($created.id) with defaulted author='$($created.author)'" -ForegroundColor Green

$updated = Invoke-ApiJson -Uri "$GatewayUrl/api/content/$($created.id)" -Method Put -Headers $adminHeaders -Body '{"title":"E2E Verification Guide v2","category":"RESEARCH","description":"Updated E2E resource","accessLevel":"STUDENT","subscriptionRequired":false}'
if ($updated.title -ne "E2E Verification Guide v2") { throw "Update failed" }
Write-Host "SUCCESS: Admin updated Content ID $($created.id)" -ForegroundColor Green

Invoke-ApiJson -Uri "$GatewayUrl/api/content/$($created.id)" -Method Delete -Headers $adminHeaders | Out-Null
Write-Host "SUCCESS: Admin deleted temporary Content ID $($created.id)" -ForegroundColor Green

$summary = Invoke-ApiJson -Uri "$GatewayUrl/api/usage/summary" -Method Get -Headers $adminHeaders
Write-Host "SUCCESS: Admin summary totalEvents=$($summary.totalEvents) | totalDurationSeconds=$($summary.totalDurationSeconds)" -ForegroundColor Green

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "  All Microservices Verified and Fully Operational!       " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
