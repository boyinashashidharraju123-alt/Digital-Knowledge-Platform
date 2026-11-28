param(
    [int]$EurekaPort = 8761,
    [int]$GatewayPort = 8080,
    [int]$AuthPort = 8081,
    [int]$KnowledgePort = 8082,
    [int]$AccessPort = 8083,
    [int]$UsagePort = 8084
)

# Script to launch all PS029 Microservices in order and verify health
$JAVA = "C:\Program Files\Java\jdk-17\bin\java.exe"
if (-not (Test-Path $JAVA)) {
    $JAVA = (Get-Command java -ErrorAction Stop).Source
}
$BASE_DIR = $PSScriptRoot
$LOG_DIR = Join-Path $BASE_DIR "logs"
New-Item -ItemType Directory -Path $LOG_DIR -Force | Out-Null

function Wait-ForHealth {
    param(
        [string]$Name,
        [int]$Port,
        [System.Diagnostics.Process]$Process,
        [int]$TimeoutSec = 60
    )
    $url = "http://localhost:$Port/actuator/health"
    $deadline = (Get-Date).AddSeconds($TimeoutSec)
    while ((Get-Date) -lt $deadline) {
        if ($Process -and $Process.HasExited) {
            $null = $Process.WaitForExit(500)
            Write-Host "  [FAIL] $Name exited early with code $($Process.ExitCode)" -ForegroundColor Red
            return $false
        }
        try {
            $res = Invoke-RestMethod -Uri $url -Method Get -TimeoutSec 2
            if ($res.status -eq "UP") {
                Write-Host "  [READY] $Name on port $Port" -ForegroundColor Green
                return $true
            }
        } catch {}
        Start-Sleep -Seconds 2
    }
    Write-Host "  [WARN] $Name on port $Port did not report UP within ${TimeoutSec}s (check logs)" -ForegroundColor Yellow
    return $false
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  Launching PS029: Digital Knowledge Platform Microservices" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$targetPorts = @($EurekaPort, $GatewayPort, $AuthPort, $KnowledgePort, $AccessPort, $UsagePort)
& (Join-Path $BASE_DIR "stop-all.ps1") -Ports $targetPorts | Out-Null

$eurekaZone = "http://localhost:$EurekaPort/eureka/"
$services = @(
    @{ Name = "eureka-server";     Jar = "eureka-server\target\eureka-server-1.0.0.jar";         Port = $EurekaPort;    WaitFirst = $true;  ExtraArgs = @("--server.port=$EurekaPort") },
    @{ Name = "auth-service";      Jar = "auth-service\target\auth-service-1.0.0.jar";           Port = $AuthPort;      WaitFirst = $false; ExtraArgs = @("--server.port=$AuthPort", "--eureka.client.service-url.defaultZone=$eurekaZone") },
    @{ Name = "knowledge-service"; Jar = "knowledge-service\target\knowledge-service-1.0.0.jar"; Port = $KnowledgePort; WaitFirst = $false; ExtraArgs = @("--server.port=$KnowledgePort", "--eureka.client.service-url.defaultZone=$eurekaZone") },
    @{ Name = "access-service";    Jar = "access-service\target\access-service-1.0.0.jar";       Port = $AccessPort;    WaitFirst = $false; ExtraArgs = @("--server.port=$AccessPort", "--eureka.client.service-url.defaultZone=$eurekaZone") },
    @{ Name = "usage-service";     Jar = "usage-service\target\usage-service-1.0.0.jar";         Port = $UsagePort;     WaitFirst = $false; ExtraArgs = @("--server.port=$UsagePort", "--eureka.client.service-url.defaultZone=$eurekaZone") },
    @{ Name = "api-gateway";       Jar = "api-gateway\target\api-gateway-1.0.0.jar";             Port = $GatewayPort;   WaitFirst = $false; ExtraArgs = @("--server.port=$GatewayPort", "--eureka.client.service-url.defaultZone=$eurekaZone") }
)

$launched = @()
Push-Location $BASE_DIR
try {
    foreach ($svc in $services) {
        $jarAbsPath = Join-Path $BASE_DIR $svc.Jar
        if (-not (Test-Path $jarAbsPath)) {
            throw "Missing JAR: $jarAbsPath. Run .\mvn.cmd package -DskipTests first."
        }
        $outLog = "logs\$($svc.Name).log"
        $errLog = "logs\$($svc.Name)-err.log"
        Write-Host "Starting $($svc.Name) (Port $($svc.Port))..." -ForegroundColor Yellow
        # Pass relative JAR path so Windows ANSI argv doesn't corrupt non-ASCII parent path segments
        $argList = @("-Xms128m", "-Xmx384m", "-jar", $svc.Jar) + $svc.ExtraArgs
        $proc = $null
        for ($attempt = 1; $attempt -le 3; $attempt++) {
            try {
                $proc = Start-Process -FilePath $JAVA `
                    -ArgumentList $argList `
                    -WorkingDirectory $BASE_DIR `
                    -RedirectStandardOutput $outLog `
                    -RedirectStandardError $errLog `
                    -PassThru `
                    -WindowStyle Hidden `
                    -ErrorAction Stop
                break
            } catch {
                if ($attempt -eq 3) {
                    throw "Failed to start $($svc.Name) after 3 attempts: $_"
                }
                Start-Sleep -Milliseconds 800
            }
        }
        $launched += @{ Service = $svc; Process = $proc }
        if ($svc.WaitFirst) {
            $ok = Wait-ForHealth -Name $svc.Name -Port $svc.Port -Process $proc -TimeoutSec 120
            if (-not $ok) { throw "Eureka server failed to start; check logs\eureka-server.log" }
        } else {
            Start-Sleep -Seconds 2
        }
    }
} finally {
    Pop-Location
}

$launched | ForEach-Object { $_.Process.Id } | Out-File -FilePath (Join-Path $BASE_DIR ".running_pids") -Encoding ASCII

Write-Host "`nWaiting for microservices to become healthy..." -ForegroundColor Cyan
$allHealthy = $true
foreach ($entry in $launched | Where-Object { -not $_.Service.WaitFirst }) {
    $ok = Wait-ForHealth -Name $entry.Service.Name -Port $entry.Service.Port -Process $entry.Process -TimeoutSec 180
    if (-not $ok) { $allHealthy = $false }
}

if (-not $allHealthy) {
    Write-Host "`nOne or more services failed to report healthy. Check logs in $LOG_DIR" -ForegroundColor Red
    exit 1
}

Write-Host "`nWaiting for API Gateway service discovery sync..." -ForegroundColor Cyan
$gwDeadline = (Get-Date).AddSeconds(45)
$gwRoutable = $false
while ((Get-Date) -lt $gwDeadline) {
    try {
        $info = Invoke-RestMethod -Uri "http://localhost:$GatewayPort/auth/info" -Method Get -TimeoutSec 2
        if ($info.service -eq "auth-service") {
            $gwRoutable = $true
            break
        }
    } catch {}
    Start-Sleep -Seconds 2
}
if ($gwRoutable) {
    Write-Host "  [READY] API Gateway routing to downstream services verified." -ForegroundColor Green
} else {
    Write-Host "  [WARN] API Gateway still syncing service registry; retry requests in a few seconds." -ForegroundColor Yellow
}

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "  All Microservices Running! Logs: $LOG_DIR" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "  - Eureka Dashboard:  http://localhost:$EurekaPort"
Write-Host "  - API Gateway:       http://localhost:$GatewayPort"
Write-Host "  - Auth Service:      http://localhost:$AuthPort"
Write-Host "  - Knowledge Service: http://localhost:$KnowledgePort"
Write-Host "  - Access Service:    http://localhost:$AccessPort"
Write-Host "  - Usage Service:     http://localhost:$UsagePort"
Write-Host "==========================================================" -ForegroundColor Green
exit 0
