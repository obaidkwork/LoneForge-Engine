# Regenerate the Windows packaging and browser raster icons from the supplied SVG.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$electron = Split-Path -Parent $PSScriptRoot
$public = Join-Path (Split-Path -Parent $electron) 'app\public'
$res = Join-Path $public 'res'
$build = Join-Path $electron 'build'
[xml]$icon = Get-Content -LiteralPath (Join-Path $res 'loneforge-symbol.svg') -Raw
$colors = @{}
$icon.SelectNodes("//*[local-name()='style']") | ForEach-Object {
    foreach ($match in [regex]::Matches($_.InnerText, '\.(\S+)\s*\{\s*fill:\s*(#[0-9a-fA-F]{6});\s*\}')) {
        $colors[$match.Groups[1].Value] = [System.Drawing.ColorTranslator]::FromHtml($match.Groups[2].Value)
    }
}

function Draw-Icon([int]$width, [int]$height, [int]$size, [System.Drawing.Imaging.PixelFormat]$format) {
    $bitmap = [System.Drawing.Bitmap]::new($width, $height, $format)
    $canvas = [System.Drawing.Graphics]::FromImage($bitmap)
    try {
        $canvas.Clear($colors['cls-2'])
        $canvas.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
        $canvas.TranslateTransform(($width - $size) / 2, ($height - $size) / 2)
        $canvas.ScaleTransform($size / 1024, $size / 1024)
        foreach ($shape in $icon.SelectNodes("//*[local-name()='polygon' or local-name()='rect']")) {
            # The full-size SVG background is already painted by Clear().
            if ($shape.LocalName -eq 'rect' -and $shape.width -eq '1024') { continue }
            $brush = [System.Drawing.SolidBrush]::new($colors[$shape.class])
            try {
                if ($shape.LocalName -eq 'rect') {
                    $canvas.FillRectangle($brush, [single]$shape.x, [single]$shape.y, [single]$shape.width, [single]$shape.height)
                } else {
                    $coords = $shape.points.Trim() -split '\s+'
                    $points = for ($i = 0; $i -lt $coords.Length; $i += 2) {
                        [System.Drawing.PointF]::new([single]$coords[$i], [single]$coords[$i + 1])
                    }
                    $canvas.FillPolygon($brush, [System.Drawing.PointF[]]$points)
                }
            } finally {
                $brush.Dispose()
            }
        }
        return $bitmap
    } finally {
        $canvas.Dispose()
    }
}

$sizes = @(16, 24, 32, 48, 64, 128, 256)
$icons = foreach ($size in $sizes) {
    $bitmap = Draw-Icon $size $size $size Format32bppArgb
    $stream = [System.IO.MemoryStream]::new()
    try {
        $bitmap.Save($stream, [System.Drawing.Imaging.ImageFormat]::Png)
        if ($size -eq 16 -or $size -eq 32) {
            [System.IO.File]::WriteAllBytes((Join-Path $public "favicon-${size}x${size}.png"), $stream.ToArray())
        }
        if ($size -eq 256) {
            [System.IO.File]::WriteAllBytes((Join-Path $res 'loneforge-symbol.png'), $stream.ToArray())
        }
        ,$stream.ToArray()
    } finally {
        $stream.Dispose()
        $bitmap.Dispose()
    }
}
$ico = [System.IO.MemoryStream]::new()
$writer = [System.IO.BinaryWriter]::new($ico)
try {
    $writer.Write([uint16]0)
    $writer.Write([uint16]1)
    $writer.Write([uint16]$sizes.Count)
    $offset = 6 + 16 * $sizes.Count
    for ($index = 0; $index -lt $sizes.Count; $index++) {
        $dimension = [byte]($sizes[$index] % 256)
        $writer.Write($dimension)
        $writer.Write($dimension)
        $writer.Write([uint16]0)
        $writer.Write([uint16]1)
        $writer.Write([uint16]32)
        $writer.Write([uint32]$icons[$index].Length)
        $writer.Write([uint32]$offset)
        $offset += $icons[$index].Length
    }
    foreach ($png in $icons) { $writer.Write([byte[]]$png) }
    foreach ($path in @((Join-Path $build 'loneforge.ico'), (Join-Path $public 'favicon.ico'))) {
        [System.IO.File]::WriteAllBytes($path, $ico.ToArray())
    }
} finally {
    $writer.Dispose()
}

$sidebar = Draw-Icon 164 314 164 Format24bppRgb
try {
    $sidebar.Save((Join-Path $build 'loneforge-nsis-sidebar.bmp'), [System.Drawing.Imaging.ImageFormat]::Bmp)
} finally {
    $sidebar.Dispose()
}