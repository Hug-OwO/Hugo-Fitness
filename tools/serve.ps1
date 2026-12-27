# Local preview server for the app folder. Only reachable from this PC.
param([int]$Port = 8321)

$root = (Resolve-Path (Join-Path $PSScriptRoot '..\app')).Path
$types = @{
  '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'
  '.webmanifest' = 'application/manifest+json'; '.png' = 'image/png'
}
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Output "Serving $root at http://localhost:$Port/"

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $response = $context.Response
    try {
      $relative = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath).TrimStart('/')
      if ($relative -eq '' -or $relative.EndsWith('/')) { $relative += 'index.html' }
      # The tests sit outside the app folder so they are never published.
      $base = if ($relative.StartsWith('tests/')) { Split-Path $root } else { $root }
      $file = [IO.Path]::GetFullPath((Join-Path $base $relative))
      $allowed = $file.StartsWith("$root\") -or $file.StartsWith("$(Split-Path $root)\tests\")
      if ($allowed -and (Test-Path -LiteralPath $file -PathType Leaf)) {
        $bytes = [IO.File]::ReadAllBytes($file)
        $type = $types[[IO.Path]::GetExtension($file)]
        if ($type) { $response.ContentType = $type }
        $response.Headers['Cache-Control'] = 'no-cache'
        $response.ContentLength64 = $bytes.Length
        if ($context.Request.HttpMethod -ne 'HEAD') { $response.OutputStream.Write($bytes, 0, $bytes.Length) }
      } else {
        $response.StatusCode = 404
      }
    } catch {
      Write-Output "Error: $_"
    } finally {
      try { $response.Close() } catch {}
    }
  }
} finally {
  $listener.Stop()
}
