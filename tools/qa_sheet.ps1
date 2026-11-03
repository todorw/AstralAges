# Packs QA screenshots into labelled contact sheets. Usage: qa_sheet.ps1 <dir> <prefix> <outdir> [perSheet]
param([string]$dir, [string]$prefix, [string]$out, [int]$per = 6)
Add-Type -AssemblyName System.Drawing
New-Item -ItemType Directory -Force $out | Out-Null
$files = Get-ChildItem $dir -Filter "$prefix*.jpg" | Sort-Object LastWriteTime
$cols = 3; $rows = [math]::Ceiling($per / $cols); $cw = 520; $ch = 293
$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
$ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]80)
$font = New-Object System.Drawing.Font('Arial', 11, [System.Drawing.FontStyle]::Bold)
$sheet = 0
for ($i = 0; $i -lt $files.Count; $i += $per) {
  $sheet++
  $bmp = New-Object System.Drawing.Bitmap(($cw * $cols), ($ch * $rows))
  $g = [System.Drawing.Graphics]::FromImage($bmp); $g.Clear([System.Drawing.Color]::Black); $g.InterpolationMode = 'HighQualityBicubic'
  for ($j = 0; $j -lt $per -and ($i + $j) -lt $files.Count; $j++) {
    $f = $files[$i + $j]; $img = [System.Drawing.Image]::FromFile($f.FullName)
    $x = ($j % $cols) * $cw; $y = [math]::Floor($j / $cols) * $ch
    $g.DrawImage($img, $x, $y, $cw, $ch)
    $g.FillRectangle([System.Drawing.Brushes]::Black, $x, $y, 240, 18)
    $g.DrawString($f.BaseName.Substring($prefix.Length), $font, [System.Drawing.Brushes]::Yellow, $x + 2, $y + 1); $img.Dispose()
  }
  $g.Dispose(); $bmp.Save(("$out\q{0:D2}.jpg" -f $sheet), $enc, $ep); $bmp.Dispose()
}
"sheets: $sheet"
