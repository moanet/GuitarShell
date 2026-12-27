param(
  [int]$ProxyPort = 8081,
  [int]$WebPort = 8010,
  [string]$ProxyDir = '',
  [string]$LogDir = '',
  [int]$MaxLifetimeSeconds = 0
)

$ErrorActionPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

if (-not $LogDir) { $LogDir = Join-Path $env:LOCALAPPDATA 'GuitarShell\logs' }
$traceFile = Join-Path $LogDir 'tray-trace.log'
function Trace([string]$msg) {
  try { ("[{0:HH:mm:ss}] {1}" -f (Get-Date), $msg) | Out-File -FilePath $traceFile -Append -Encoding utf8 } catch { }
}
Trace "start: proxy=$ProxyPort web=$WebPort pid=$PID"

$icoPath = Join-Path $PSScriptRoot 'guitarshell.ico'
$webUrl = "http://127.0.0.1:$WebPort/"

# ---- 单实例：同一时间只允许一个托盘图标 ----
$mutex = [System.Threading.Mutex]::new($false, 'Global\GuitarShellLocalServiceTray')
$owned = $false
try { $owned = $mutex.WaitOne(0) } catch { $owned = $false }
if (-not $owned) { Trace "exit: mutex busy"; exit 0 }
Trace "mutex ok"

function Test-Listening([int]$port) {
  $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  return ($null -ne $conn)
}

function Get-ListenerPid([int]$port) {
  $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  if ($null -eq $conn) { return 0 }
  return [int](@($conn)[0].OwningProcess)
}

function Stop-OwnService([int]$port, [string]$pattern) {
  $procId = Get-ListenerPid $port
  if ($procId -le 0) { return }
  $cmdLine = (Get-CimInstance Win32_Process -Filter "ProcessId=$procId").CommandLine
  if ($cmdLine -and $cmdLine -match $pattern) {
    Trace "stop: port=$port pid=$procId"
    Stop-Process -Id $procId -Force
  }
}

# ---- 托盘图标 ----
$notifyIcon = New-Object System.Windows.Forms.NotifyIcon
try {
  if (Test-Path $icoPath) { $notifyIcon.Icon = New-Object System.Drawing.Icon($icoPath) }
  else { $notifyIcon.Icon = [System.Drawing.SystemIcons]::Application }
} catch {
  $notifyIcon.Icon = [System.Drawing.SystemIcons]::Application
}
$notifyIcon.Text = "GuitarShell 本地服务 · 检测中"
$notifyIcon.Visible = $true

$script:quit = $false

$menu = New-Object System.Windows.Forms.ContextMenuStrip
$menuStatus = New-Object System.Windows.Forms.ToolStripMenuItem
$menuStatus.Text = "状态：检测中"
$menuStatus.Enabled = $false
[void]$menu.Items.Add($menuStatus)

$menuOpen = New-Object System.Windows.Forms.ToolStripMenuItem
$menuOpen.Text = "打开网页（127.0.0.1:$WebPort）"
$menuOpen.Add_Click({ Start-Process $script:webUrl })
[void]$menu.Items.Add($menuOpen)

$menuLog = New-Object System.Windows.Forms.ToolStripMenuItem
$menuLog.Text = "打开日志目录"
$menuLog.Add_Click({ Start-Process 'explorer.exe' $script:LogDir })
[void]$menu.Items.Add($menuLog)

$menuStop = New-Object System.Windows.Forms.ToolStripMenuItem
$menuStop.Text = "停止全部服务"
$menuStop.Add_Click({
    Stop-OwnService -port $script:WebPort -pattern 'http\.server'
    Stop-OwnService -port $script:ProxyPort -pattern 'proxy\.js'
    $script:quit = $true
})
[void]$menu.Items.Add($menuStop)

$menuQuit = New-Object System.Windows.Forms.ToolStripMenuItem
$menuQuit.Text = "关闭图标（不停服务）"
$menuQuit.Add_Click({ $script:quit = $true })
[void]$menu.Items.Add($menuQuit)

$notifyIcon.ContextMenuStrip = $menu

# ---- 生命周期轮询：任一服务在跑就留着图标，全部停 6 秒后自退 ----
$seenRunning = $false
$misses = 0
$tick = 0
$startedAt = Get-Date

while (-not $script:quit) {
  [System.Windows.Forms.Application]::DoEvents()

  $tick++
  if ($tick % 4 -eq 0) {
    $proxyUp = Test-Listening $ProxyPort
    $webUp = Test-Listening $WebPort
    if ($proxyUp -or $webUp) {
      $seenRunning = $true
      $misses = 0
      $proxyText = if ($proxyUp) { "代理 $ProxyPort 运行中" } else { "代理 $ProxyPort 已停止" }
      $webText = if ($webUp) { "网页 $WebPort 运行中" } else { "网页 $WebPort 已停止" }
      $menuStatus.Text = "$proxyText · $webText"
      if ($proxyUp -and $webUp) { $notifyIcon.Text = "GuitarShell 本地服务 · 运行中" }
      else { $notifyIcon.Text = "GuitarShell 本地服务 · 部分运行" }
    } else {
      $menuStatus.Text = "全部已停止"
      $notifyIcon.Text = "GuitarShell 本地服务 · 已停止"
      if ($seenRunning) {
        $misses++
        if ($misses -ge 3) { Trace "exit: all services stopped"; break }
      } elseif (((Get-Date) - $startedAt).TotalSeconds -ge 120) {
        Trace "exit: never started"
        break
      }
    }
  }

  if ($MaxLifetimeSeconds -gt 0 -and ((Get-Date) - $startedAt).TotalSeconds -ge $MaxLifetimeSeconds) { break }
  Start-Sleep -Milliseconds 500
}

$notifyIcon.Visible = $false
$notifyIcon.Dispose()
Trace "exit: normal"