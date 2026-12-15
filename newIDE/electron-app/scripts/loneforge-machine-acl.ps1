
# Embedded at build time. Checks only the proposed machine installation path.
$ErrorActionPreference = 'Stop'
try {
    $target = [IO.Path]::GetFullPath($env:LF_SETUP_DESTINATION)
    $existingTarget = [IO.Directory]::Exists($target)
    $parent = [IO.DirectoryInfo]::new([IO.Path]::GetDirectoryName($target))
    $drive = [IO.DriveInfo]::new($parent.Root.FullName)
    if ($drive.DriveFormat -ne 'NTFS') { exit 2 }
    $trust = @('S-1-5-18','S-1-5-32-544',
        'S-1-5-80-956008885-3418522649-1831038044-1853292631-2271478464')
    $sidType = [Security.Principal.SecurityIdentifier]
    $writeOrReplace = 0x000D0156 # create/write, change ACL/owner, DELETE, DELETE_CHILD
    $replaceAncestor = 0x000D0040
    if ($existingTarget) { $node = [IO.DirectoryInfo]::new($target) } else { $node = $parent }
    while ($null -ne $node) {
        $attrs = [IO.File]::GetAttributes($node.FullName)
        if (($attrs -band [IO.FileAttributes]::ReparsePoint) -ne 0) { exit 2 }
        $acl = Get-Acl -LiteralPath $node.FullName
        if (($trust -notcontains $acl.GetOwner($sidType).Value)) { exit 2 }
        $checkContent = $node.FullName -eq $target -or $node.FullName -eq $parent.FullName
        $mask = if ($checkContent) { $writeOrReplace } else { $replaceAncestor }
        foreach ($rule in $acl.GetAccessRules($true, $true, $sidType)) {
            if ($rule.AccessControlType -ne 'Allow' -or
                $trust -contains $rule.IdentityReference.Value -or
                ($rule.FileSystemRights -band $mask) -eq 0) { continue }
            $inheritOnly = ($rule.PropagationFlags -band [Security.AccessControl.PropagationFlags]::InheritOnly) -ne 0
            # Creator Owner's inherit-only ACE applies to whoever creates a
            # child, and that child is itself checked when it already exists.
            if ($inheritOnly -and (!$checkContent -or $rule.IdentityReference.Value -eq 'S-1-3-0')) { continue }
            exit 2
        }
        $node = $node.Parent
    }
    exit 0
} catch { exit 2 }
