<#
.SYNOPSIS
    Active ou désactive de manière STRICTEMENT NON DESTRUCTIVE les liens partenaires
    dans config/affiliates.json (les partenaires non fournis affichent [KEEP]).
.EXAMPLE
    .\scripts\activate_affiliates.ps1 -LesTricoloresUrl "https://www.lestricolores.fr/?af=1234" -Push
    .\scripts\activate_affiliates.ps1 -Disable "kandbaz"
#>
param(
    [string]$LesTricoloresUrl = "",
    [string]$SeDomicilierUrl = "",
    [string]$LegalPlaceDomUrl = "",
    [string]$KandbazUrl = "",
    [string]$LegalPlaceUrl = "",
    [string]$LegalstartUrl = "",
    [string]$KeobizUrl = "",
    [string]$QontoUrl = "",
    [string]$ShineUrl = "",
    [string]$IndyUrl = "",
    [string]$AbbyUrl = "",
    [string[]]$Disable = @(),
    [string[]]$AddAllowedHost = @(),
    [switch]$Push
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$affPath = Join-Path $root "config\affiliates.json"
$cfg = Get-Content $affPath -Raw -Encoding UTF8 | ConvertFrom-Json

# Optional verified host allowlist extension ("partner:hostname" or "hostname")
$extraHostsByPartner = @{}
$globalExtraHosts = @()
foreach ($entry in $AddAllowedHost) {
    $clean = $entry.Trim().ToLowerInvariant()
    if (-not $clean) { continue }
    if ($clean -match '^([a-z0-9-]+):([a-z0-9.-]+\.[a-z]{2,})$') {
        $pKey = $Matches[1]
        $hVal = $Matches[2]
        if (-not $extraHostsByPartner.ContainsKey($pKey)) { $extraHostsByPartner[$pKey] = @() }
        $extraHostsByPartner[$pKey] += $hVal
    } elseif ($clean -match '^[a-z0-9.-]+\.[a-z]{2,}$') {
        $globalExtraHosts += $clean
    } else {
        throw "Invalid -AddAllowedHost value '$entry'. Expected 'hostname' or 'partner:hostname'."
    }
}

function Test-HostAllowed([string]$hostName, $partner, $rootCfg) {
    foreach ($h in $partner.allowed_hosts) {
        $hl = ([string]$h).ToLowerInvariant().Trim()
        if ($hl -and ($hostName -eq $hl -or $hostName.EndsWith(".$hl"))) { return $true }
    }
    foreach ($suf in $rootCfg.allowed_host_suffixes) {
        $sl = ([string]$suf).ToLowerInvariant().Trim()
        if ($sl.StartsWith(".") -and $hostName.EndsWith($sl) -and $hostName.Length -gt $sl.Length) { return $true }
    }
    return $false
}

$updates = [ordered]@{
    "les-tricolores"           = $LesTricoloresUrl
    "sedomicilier"             = $SeDomicilierUrl
    "legalplace-domiciliation" = $LegalPlaceDomUrl
    "kandbaz"                  = $KandbazUrl
    "legalplace"               = $LegalPlaceUrl
    "legalstart"               = $LegalstartUrl
    "keobiz"                   = $KeobizUrl
    "qonto"                    = $QontoUrl
    "shine"                    = $ShineUrl
    "indy"                     = $IndyUrl
    "abby"                     = $AbbyUrl
}

$disableSet = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
foreach ($d in $Disable) {
    $cleanD = $d.Trim()
    if ($cleanD) { [void]$disableSet.Add($cleanD) }
}

foreach ($key in $updates.Keys) {
    $partner = $cfg.providers.$key
    if ($null -eq $partner) { throw "Unknown provider key in config/affiliates.json: $key" }

    if ($disableSet.Contains($key)) {
        $partner.affiliate_url = ""
        $partner.is_affiliate = $false
        Write-Host ("[DISABLE] {0,-26} -> direct link only (is_affiliate=false)" -f $key) -ForegroundColor Yellow
        continue
    }

    $rawUrl = $updates[$key].Trim()
    if ($rawUrl.Length -eq 0) {
        $statusLabel = if ($partner.is_affiliate) { "ACTIVE ($($partner.affiliate_url))" } else { "DIRECT (non-affiliated)" }
        Write-Host ("[KEEP]    {0,-26} -> {1}" -f $key, $statusLabel) -ForegroundColor DarkGray
        continue
    }

    if (-not ($rawUrl -match '^https://')) {
        throw "Invalid URL for ${key}: must start with https:// (got: $rawUrl)"
    }

    # Extend allowed_hosts if explicitly passed
    $allowedList = [System.Collections.Generic.List[string]]::new()
    foreach ($h in $partner.allowed_hosts) { $allowedList.Add([string]$h) }
    $candidates = @($globalExtraHosts) + @(if ($extraHostsByPartner.ContainsKey($key)) { $extraHostsByPartner[$key] } else { @() })
    foreach ($newHost in $candidates) {
        if (-not ($allowedList | Where-Object { $_.ToLowerInvariant() -eq $newHost })) {
            $allowedList.Add($newHost)
            Write-Host "[ALLOWHOST] $key += $newHost" -ForegroundColor Cyan
        }
    }
    $partner.allowed_hosts = @($allowedList)

    $uri = [System.Uri]$rawUrl
    $hostName = $uri.Host.ToLowerInvariant()
    if (-not (Test-HostAllowed $hostName $partner $cfg)) {
        throw "Blocked unverified affiliate host '$hostName' for $key. Pass -AddAllowedHost `"${key}:${hostName}`" if verified official."
    }

    $partner.affiliate_url = $rawUrl
    $partner.is_affiliate = $true
    Write-Host ("[ACTIVE]  {0,-26} -> {1} (rel=sponsored enabled)" -f $key, $rawUrl) -ForegroundColor Green
}

$jsonOut = ($cfg | ConvertTo-Json -Depth 10) + "`n"
[System.IO.File]::WriteAllText($affPath, $jsonOut, [System.Text.UTF8Encoding]::new($false))

Set-Location $root
Write-Host "`nRunning npm run verify (Vitest + astro check + production build)..." -ForegroundColor Cyan
npm run verify
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

if ($Push) {
    git add config/affiliates.json
    git commit -m "chore(affiliates): update verified partner links"
    git push origin main
    Write-Host "[DEPLOYED] Pushed to origin/main -> Cloudflare Pages auto-rebuild triggered." -ForegroundColor Green
} else {
    Write-Host "`n[DRY-RUN OK] Re-run with -Push to commit and deploy to Cloudflare Pages." -ForegroundColor Yellow
}
