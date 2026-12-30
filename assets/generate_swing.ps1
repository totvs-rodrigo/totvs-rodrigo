Add-Type -AssemblyName System.Drawing

$sourcePath = Join-Path $PSScriptRoot 'devspidey90.gif'
$outputPath = Join-Path $PSScriptRoot 'swing.gif'
$width = 700
$height = 170
$frameCount = 46
$spriteScale = 0.8
$spriteWidth = [int](152 * $spriteScale)
$spriteHeight = [int](200 * $spriteScale)
$source = [System.Drawing.Image]::FromFile($sourcePath)
$timeDimension = [System.Drawing.Imaging.FrameDimension]::Time
$sourceFrameCount = $source.GetFrameCount($timeDimension)
$frames = [System.Collections.Generic.List[System.Drawing.Bitmap]]::new()

try {
    for ($frame = 0; $frame -lt $frameCount; $frame++) {
        [void]$source.SelectActiveFrame($timeDimension, ($frame % $sourceFrameCount))
        $bitmap = [System.Drawing.Bitmap]::new($width, $height, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
        $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
        $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.Clear([System.Drawing.Color]::FromArgb(14, 3, 18))

        # Subtle parallax stars on a deep plum space background.
        for ($i = 0; $i -lt 96; $i++) {
            $x = ($i * 83 + $frame * (($i % 3) + 1) * 2) % $width
            $y = ($i * 47 + 19) % $height
            $radius = if (($i + $frame) % 6 -eq 0) { 2 } else { 1 }
            $alpha = if (($i + $frame) % 5 -eq 0) { 220 } else { 115 }
            $brush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb($alpha, 214, 196, 235))
            $graphics.FillEllipse($brush, $x, $y, $radius, $radius)
            $brush.Dispose()
        }
        for ($i = 0; $i -lt 10; $i++) {
            $x = ($i * 67 + $frame * 4) % $width
            $y = 14 + (($i * 37) % 140)
            $pen = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(85, 123, 109, 151), 1)
            $graphics.DrawLine($pen, $x, $y, $x + 9, $y - 2)
            $pen.Dispose()
        }

        # Keep the attached GIF's own 23-frame motion and slide it smoothly across the banner.
        $progress = $frame / ($frameCount - 1.0)
        $x = -8 + [int](594 * $progress)
        $y = 5 + [int](4 * [Math]::Sin($progress * [Math]::PI * 2))
        $destination = [System.Drawing.Rectangle]::new($x, $y, [int]$spriteWidth, [int]$spriteHeight)
        $graphics.DrawImage($source, $destination)
        $graphics.Dispose()
        $frames.Add($bitmap)
    }

    # Tell the GIF encoder to loop forever and show each frame for 5/100 second.
    $delayBytes = [byte[]]::new($frameCount * 4)
    for ($i = 0; $i -lt $frameCount; $i++) { $delayBytes[$i * 4] = 5 }
    $loopBytes = [byte[]]@(0, 0)
    foreach ($item in @(
        @{ Id = 0x5100; Type = 4; Value = $delayBytes },
        @{ Id = 0x5101; Type = 3; Value = $loopBytes }
    )) {
        $property = [System.Runtime.Serialization.FormatterServices]::GetUninitializedObject([System.Drawing.Imaging.PropertyItem])
        $property.Id = $item.Id
        $property.Type = $item.Type
        $property.Len = $item.Value.Length
        $property.Value = $item.Value
        $frames[0].SetPropertyItem($property)
    }

    $gifCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.FormatID -eq [System.Drawing.Imaging.ImageFormat]::Gif.Guid }
    $parameters = [System.Drawing.Imaging.EncoderParameters]::new(1)
    $parameters.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new([System.Drawing.Imaging.Encoder]::SaveFlag, [long][System.Drawing.Imaging.EncoderValue]::MultiFrame)
    $frames[0].Save($outputPath, $gifCodec, $parameters)
    for ($i = 1; $i -lt $frames.Count; $i++) {
        $parameters.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new([System.Drawing.Imaging.Encoder]::SaveFlag, [long][System.Drawing.Imaging.EncoderValue]::FrameDimensionTime)
        $frames[0].SaveAdd($frames[$i], $parameters)
    }
    $parameters.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new([System.Drawing.Imaging.Encoder]::SaveFlag, [long][System.Drawing.Imaging.EncoderValue]::Flush)
    $frames[0].SaveAdd($parameters)
    $parameters.Dispose()
}
finally {
    foreach ($frame in $frames) { $frame.Dispose() }
    $source.Dispose()
}
