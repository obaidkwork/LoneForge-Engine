param(
  [string]$Payload,
  [Parameter(Mandatory=$true)][string]$Output,
  [string]$SwitzerDirectory,
  [switch]$Uninstaller
)
$ErrorActionPreference = 'Stop'
$src = Split-Path -Parent $PSScriptRoot
$ui = Join-Path $src 'setup-wizard'
$framework = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
$wpf = Join-Path $framework 'WPF'
$Output = [IO.Path]::GetFullPath($Output)
[IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($Output)) | Out-Null
$hashFile = $null
$payloadResources = @()
try {
  if (!$Uninstaller) {
    if (!$Payload) { throw 'An NSIS payload is required to build the installer.' }
    $Payload = (Resolve-Path -LiteralPath $Payload).Path
    if ($Payload -eq $Output) { throw 'The frontend must not overwrite the embedded payload.' }
    $hashFile = Join-Path ([IO.Path]::GetDirectoryName($Output)) ('payload-' + [Guid]::NewGuid().ToString('N') + '.sha256')
    (Get-FileHash -LiteralPath $Payload -Algorithm SHA256).Hash | Set-Content -LiteralPath $hashFile -Encoding ascii
    $payloadResources = @('/main:Setup',('/resource:' + $Payload + ',Payload.exe,private'),('/resource:' + $hashFile + ',Payload.sha256,private'))
  } else {
    $payloadResources = @('/main:Removal',(Join-Path $ui 'Removal.cs'))
  }
  $args = @('/nologo','/optimize+','/target:winexe','/platform:x64',
    ('/out:' + $Output),
    ('/win32icon:' + (Join-Path $src 'build\loneforge.ico')),
    ('/win32manifest:' + (Join-Path $ui 'Setup.manifest')),
    ('/reference:' + (Join-Path $wpf 'PresentationFramework.dll')),
    ('/reference:' + (Join-Path $wpf 'PresentationCore.dll')),
    ('/reference:' + (Join-Path $wpf 'WindowsBase.dll')),
    ('/reference:' + (Join-Path $framework 'System.Xaml.dll')),
    '/reference:System.Windows.Forms.dll','/reference:Microsoft.CSharp.dll',
    ('/resource:' + (Join-Path $ui 'Setup.xaml') + ',Setup.xaml,private'),
    ('/resource:' + (Join-Path $ui 'art\Logo.png') + ',Logo.png,private'),
    ('/resource:' + (Join-Path (Split-Path -Parent $src) 'app\public\res\loneforge-symbol.png') + ',Mark.png,private'),
    (Join-Path $ui 'Setup.cs')) + $payloadResources
  foreach ($name in @('user','monitor','shield-check','folder-open','check-circle')) {
    $args += ('/resource:' + (Join-Path $ui "art\$name.svg") + ",$name.svg,private")
  }
  if ($SwitzerDirectory) {
    foreach ($name in @('Switzer-Light.otf','Switzer-Bold.otf','FFL.txt')) {
      $font = Join-Path $SwitzerDirectory $name
      if (!(Test-Path -LiteralPath $font -PathType Leaf)) { throw "Private font resource missing: $name" }
      $args += ('/resource:' + $font + ",$name,private")
    }
  }
  & (Join-Path $framework 'csc.exe') @args
  if ($LASTEXITCODE -ne 0) { throw "Wizard compilation failed: $LASTEXITCODE" }
  Get-Item -LiteralPath $Output | Select-Object FullName, Length
} finally {
  if ($hashFile) { Remove-Item -LiteralPath $hashFile -ErrorAction SilentlyContinue }
}
