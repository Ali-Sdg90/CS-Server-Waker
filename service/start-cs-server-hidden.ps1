Start-Sleep -Seconds 3

$node = "C:\Program Files\nodejs\node.exe"

$script = "C:\Users\alisd\OneDrive\Documents\GitHub\CS-Server-Waker\service\app.js"

$wd = "C:\Users\alisd\OneDrive\Documents\GitHub\CS-Server-Waker\service"

Start-Process -FilePath $node -ArgumentList $script -WorkingDirectory $wd -WindowStyle Hidden
