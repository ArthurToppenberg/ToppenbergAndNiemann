# dmx-helper.ps1: test report for the web developer

Tested 2026-12-07 on the Windows 11 PC that has the dongle and the LED bar (FTDI VID_0403 PID_6001, no serial
number; FTDI driver 2.12.36.20 with `ftd2xx.dll`; Stairville LED Bar 240/8 in 24-channel mode, address d001).
Everything marked "seen" was observed on this PC. The person at the PC watched the bar and confirmed what it did.

**Short version:** the script works on Windows PowerShell 5.1 with the real dongle and the real bar. I made two
small fixes (below). The driver auto-download could not be verified, PowerShell 7 was not available to test, and
this PC has Smart App Control switched off, so the script was not tested with it on. See section 4.

## 1. What I tested and what I saw

| # | Test | Result |
|---|---|---|
| 1 | Run with `powershell.exe` 5.1 via `Get-Content -Raw dmx-helper.ps1 \| iex` (same as `irm \| iex` without the network) | Compiles, starts, prints "DMX helper running on ws://127.0.0.1:5336" and "Dongle found: sending DMX." |
| 1 | Admin rights | Not needed. The shell was not elevated; `HttpListener` on `http://127.0.0.1:5336/` started fine |
| 2 | WebSocket with Origin `https://app.tnevents.dk`, `http://localhost:5335`, `http://127.0.0.1:5335` | Each connects and gets `{"dongle":true}` first |
| 2 | Bad origins: `http://evil.example`, `http://localhost:5336`, `https://app.tnevents.dk.evil.com`, trailing slash, upper case, no Origin | All refused with HTTP 403 |
| 2 | Plain HTTP GET (not a WebSocket) with a good Origin | 403 |
| 2 | Upgrade request with `Host: evil.com:5336` and a good Origin | 403 |
| 2 | Upgrade request with `Host: localhost:5336` (client used `ws://localhost:5336/`) | Connects. Works as well as 127.0.0.1 |
| 3 | Light test through a WebSocket client, 5 s per step, 3 rounds: ch1 only, ch2 only, ch3 only, ch1-3, ch1-24 | **Seen:** every step lit the right colour on the bar (red, green, blue, segment 1 white, whole bar white) |
| 3 | Client disconnects | **Seen:** bar went dark each time (all channels zeroed) |
| 5 | Ctrl+C sent to the helper's console while a page was still connected and all 24 channels were at 255 | **Seen:** bar went dark. The process exited within 5 s, nothing on stderr, port 5336 freed |
| 5 | Same console window: run, Ctrl+C, run, Ctrl+C, run, Ctrl+C (fed by a redirected console with real Ctrl+C events) | Every run started, answered a probe, and stopped cleanly. The window survived. Port was free after each stop |
| 5 | Second copy started in another window while the first runs | Second copy prints `Could not start on port 5336: ... conflicts with an existing registration` and `Is the helper already running in another window?`, then exits. First copy keeps working |

The DMX output itself (250000 baud, 8N2, 1 ms break via `FT_SetBreakOn`, 200 us mark, start code 0 + 512 channels,
every 30 ms) lit the bar with no change needed. This matches what QLC+ does through D2XX. The earlier Web Serial /
COM-port route did not light this dongle.

## 2. What I changed in the script (diff)

Both changes are in `Serve`. The file is still ASCII only (0 bytes above 127) and still C# 5 compatible.

1. **Close handshake.** The helper never answered a page's WebSocket close, so a polite close failed ("An internal
   WebSocket error occurred") and a browser would see close code 1006. Now it replies with `CloseOutputAsync`.
   **Seen after the fix:** a polite close completes in about 4 ms with status `NormalClosure`.
2. **Messages longer than the 1024-byte buffer.** They arrive in pieces. The old code ignored the pieces that
   were not the last, but treated the last piece (if 512 bytes or less) as a complete message and applied it to the
   levels. Now the whole message is ignored. This one is reasoned from the code and compiles and runs, but I did
   not watch it on the bar.

```diff
@@ -262,11 +262,20 @@
             Console.WriteLine("Page connected.");
             await Say(ws);
             byte[] buffer = new byte[1024];
+            bool tooLong = false; // true while the pieces of a message longer than the buffer go by
             while (ws.State == WebSocketState.Open)
             {
                 WebSocketReceiveResult result = await ws.ReceiveAsync(new ArraySegment<byte>(buffer), CancellationToken.None);
-                if (result.MessageType == WebSocketMessageType.Close) break;
-                if (result.MessageType == WebSocketMessageType.Binary && result.EndOfMessage && result.Count <= Channels)
+                if (result.MessageType == WebSocketMessageType.Close)
+                {
+                    // Answer the page's close, so it sees a normal close and not an error.
+                    try { await ws.CloseOutputAsync(WebSocketCloseStatus.NormalClosure, "", CancellationToken.None); } catch (Exception) { }
+                    break;
+                }
+                if (!result.EndOfMessage) { tooLong = true; continue; } // Longer than the buffer: ignore all of it.
+                bool use = !tooLong && result.MessageType == WebSocketMessageType.Binary && result.Count <= Channels;
+                tooLong = false;
+                if (use)
                 {
                     lock (gate)
                     {
```

## 3. What I did not change but you should know

- **Closing the window with the X button does not black out the lights.** Only Ctrl+C (the `finally` block) runs
  `Stop()`. If the window is closed while lights are on, the process just dies and DMX stops; what the bar does
  then depends on the fixture. I did not test this. The script's header says "Closing it stops the DMX output",
  which is true, but it does not send zeros first. Consider a console-close handler if that matters.
- **The `dongle` flag is a static.** If the script is run again in the same PowerShell process, a page that connects
  before the sender thread opens the dongle gets the old value. This only shows in the first second and only for a
  re-run in the same process.
- **Only device index 0 is used.** With two FTDI devices plugged in, it takes the first one.
- **A page that sends text or an empty binary message:** text is ignored; an empty binary message (0 bytes) sets
  every channel to 0.
- **`{"dongle":false}` while running was not tested** (I did not unplug the dongle).
- **A harness note, not a script bug:** stopping a second run inside a nested `[powershell]::Create()` runspace
  hung in my test harness before the helper's own `Stop()` ran. A realistic same-window test (above) passed three
  times in a row, so I treat that as an artifact of the harness.

## 4. What still does not work or is unverified

1. **Driver auto-download and the SHA-256 are NOT verified.** `https://ftdichip.com/wp-content/uploads/2021/08/CDM212364_Setup.zip`
   returned **HTTP 403 Forbidden** to a plain `Invoke-WebRequest` (default User-Agent). The script itself sends
   `-UserAgent 'Mozilla/5.0'`, which probably gets past that, but I was not allowed to retry with that header, so the
   file was never downloaded and the hash `10C399AC...9FB1` is unconfirmed. Also unchecked: whether the zip really
   contains `CDM*_Setup.exe` at the top level (the script looks for exactly that pattern). I did not run the install
   path, as agreed.
2. **PowerShell 7 was not tested.** `pwsh` is not installed on this PC, so the `Core` branch (the long
   `-ReferencedAssemblies` list) is untested.
3. **Smart App Control was switched off on this PC** (the owner turned it off earlier for another program), so the
   script was **not tested with it on**. With it on, Windows may refuse the DLL that `Add-Type` compiles at run time.
   This matters for anyone whose Windows 11 has it on, which is the default on new installs. It needs a separate test
   on a PC with it on.
4. **`irm <url> | iex` over the network was not tested.** I fed the same file through `Get-Content -Raw | iex`.
5. **A real browser page** (the web app on `localhost:5335` or `app.tnevents.dk`) was not used. Test clients were
   PowerShell `ClientWebSocket` programs. Brave/Chrome behaviour for `ws://127.0.0.1` from an https page is not
   verified.
6. Break and timing were not measured beyond "it lights the bar"; I did not need to change them.

## 5. Left on the PC

- Original script saved as a copy before editing: the scratchpad folder of this session (`dmx-helper.ps1.orig`).
- Test scripts and logs are in the same scratchpad folder; nothing was installed or changed for this test.
- No helper process is running now, and the bar holds zeros.
