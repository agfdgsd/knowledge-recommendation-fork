param(
  [string]$PptPath = "",
  [string]$OutputDir = "",
  [int]$Width = 3840,
  [int]$Height = 2160
)

$ProjectRoot = Resolve-Path (Join-Path $PSScriptRoot "..")

if (-not $PptPath) {
  $PptPath = Join-Path $ProjectRoot "..\Demo所需合规知识点_0624.pptx"
}
if (-not $OutputDir) {
  $OutputDir = Join-Path $ProjectRoot ".ppt_export_tmp_4k"
}

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

$pptApp = New-Object -ComObject PowerPoint.Application
try {
  $presentation = $pptApp.Presentations.Open($PptPath, $true, $false, $false)
  try {
    for ($i = 1; $i -le $presentation.Slides.Count; $i++) {
      $file = Join-Path $OutputDir ("slide-{0:D2}.png" -f $i)
      $presentation.Slides.Item($i).Export($file, "PNG", $Width, $Height) | Out-Null
    }
    Write-Output "Exported $($presentation.Slides.Count) slides to $OutputDir"
  } finally {
    $presentation.Close()
  }
} finally {
  $pptApp.Quit()
}
