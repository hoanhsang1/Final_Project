param(
    [string]$OutDir = "$env:TEMP\mems_deck_png",
    [string]$File = "PROJECT_PRESENTATION.pptx"
)
$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
Get-ChildItem -Path $OutDir -Filter *.png -ErrorAction SilentlyContinue | Remove-Item -Force
$app = New-Object -ComObject PowerPoint.Application
$pres = $app.Presentations.Open((Resolve-Path $File).Path, $true, $false, $false)
$count = $pres.Slides.Count
for ($i = 1; $i -le $count; $i++) {
    $name = Join-Path $OutDir ("slide{0:00}.png" -f $i)
    $pres.Slides.Item($i).Export($name, "PNG", 1600, 900)
}
$pres.Close()
$app.Quit()
Write-Output "exported $count slides to $OutDir"
