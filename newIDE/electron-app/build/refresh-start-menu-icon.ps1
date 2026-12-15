param(
    [Parameter(Mandatory = $true)][string]$ShortcutPath,
    [Parameter(Mandatory = $true)][string]$ApplicationPath
)
$ErrorActionPreference = 'Stop'

# Preserve target, arguments and working directory. Never recreate a removed link.
$iconPath = Join-Path (Split-Path -Parent $ApplicationPath) 'resources\branding\loneforge-start-menu-v2.ico'
if (!(Test-Path -LiteralPath $ShortcutPath -PathType Leaf) -or
    !(Test-Path -LiteralPath $iconPath -PathType Leaf)) { exit 1 }

$shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut($ShortcutPath)
if (!$shortcut.TargetPath -or
    ![string]::Equals([IO.Path]::GetFullPath($shortcut.TargetPath),
      [IO.Path]::GetFullPath($ApplicationPath), [StringComparison]::OrdinalIgnoreCase)) { exit 1 }

$iconLocation = "$iconPath,0"
if ($shortcut.IconLocation -ne $iconLocation) {
    $shortcut.IconLocation = $iconLocation
    $shortcut.Save()
    # Notify Explorer about this shortcut only, not the system-wide icon cache.
    Add-Type -Namespace LoneForge -Name ShellNotification -MemberDefinition @"
[System.Runtime.InteropServices.DllImport("shell32.dll", CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
public static extern void SHChangeNotify(uint evt, uint flags, string item, System.IntPtr unused);
"@
    [LoneForge.ShellNotification]::SHChangeNotify(0x2000, 5, $ShortcutPath, [IntPtr]::Zero)
}
