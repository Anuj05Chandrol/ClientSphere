$ErrorActionPreference="Stop"
Set-Location $PSScriptRoot
Add-Type -AssemblyName System.Speech
$s=New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.Rate=0
$n=0
foreach($line in Get-Content lessons.txt -Encoding utf8){
 $x=$line.Split('|')
 if($x.Count -eq 2){
  $s.SetOutputToWaveFile("$pwd\work\$n.wav")
  $s.Speak($x[1])
  $s.SetOutputToNull()
  $n++
 }
}
$s.Dispose()
Write-Output "$n narrated steps"
