param(
    [int[]]$Ports = @(8761, 8080, 8081, 8082, 8083, 8084, 8085)
)

# Script to stop all running PS029 Microservices
$BASE_DIR = $PSScriptRoot

if (Test-Path "$BASE_DIR\.running_pids") {
    $pids = Get-Content "$BASE_DIR\.running_pids"
    foreach ($pidNum in $pids) {
        if ($pidNum -and $pidNum -match '^\d+$') {
            try {
                $proc = Get-Process -Id [int]$pidNum -ErrorAction SilentlyContinue
                if ($proc -and $proc.ProcessName -match '^java') {
                    Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
                    Write-Host "Stopped process ID $($proc.Id)" -ForegroundColor Yellow
                }
            } catch {}
        }
    }
    Remove-Item "$BASE_DIR\.running_pids" -Force -ErrorAction SilentlyContinue
}

# Also kill any processes listening on the target ports
foreach ($port in $Ports) {
    try {
        $netstat = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
        if ($netstat) {
            foreach ($conn in $netstat) {
                if ($conn.OwningProcess -gt 4) {
                    Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
                    Write-Host "Stopped process $($conn.OwningProcess) on port $port" -ForegroundColor Green
                }
            }
        }
    } catch {}
}

Write-Host "All PS029 Microservices stopped." -ForegroundColor Green
