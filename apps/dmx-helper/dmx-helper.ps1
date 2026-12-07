# DMX helper for tn app (Windows).
#
# The OpenDMX dongle has no DMX chip of its own: the computer must make the whole signal, with
# exact timing. A browser can't do that, so this program does it and the page only tells it the
# channel levels over a WebSocket on this computer. It talks to the dongle through FTDI's D2XX
# driver, the way QLC+ does, so FTDI's driver must be installed.
#
# install.ps1 puts it on a PC so it starts hidden at login. Run by hand, it shows a window: close it or
# press Ctrl+C to stop. However it ends (Ctrl+C, closing the window, logging off, shutting down), the
# lights are blacked out first.
# This file is ASCII only, so Windows PowerShell 5.1 reads it correctly however it was fetched.

# Which version this is, as the git tag install.ps1 got it from (dmx-helper-v1 ...). Run by hand, it has none.
param([string]$Version = '')

$ErrorActionPreference = 'Stop'

$Port = 5336
# Pages allowed to connect: tn app, and tn app running with pnpm dev. Anything else is refused.
$Origins = [string[]]@('https://app.tnevents.dk', 'http://localhost:5335', 'http://127.0.0.1:5335')

if ($env:OS -ne 'Windows_NT') { throw 'This helper only runs on Windows.' }

Add-Type -Namespace Native -Name Loader -MemberDefinition '[DllImport("kernel32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr LoadLibrary(string name);'

# D2XX is installed with FTDI's driver as ftd2xx.dll.
function Test-Driver { [Native.Loader]::LoadLibrary('ftd2xx.dll') -ne [IntPtr]::Zero }

if (-not (Test-Driver)) {
  Write-Host 'The FTDI driver is not installed, and this helper needs it to use the DMX dongle.'
  Write-Host 'Download it from https://ftdichip.com/drivers/vcp-drivers/ (Windows: the "setup executable"), install it, and run this again.'
  return
}

$source = @'
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Net;
using System.Net.WebSockets;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

// FTDI's D2XX driver. Every call returns 0 when it worked.
public static class D2xx
{
    const string Dll = "ftd2xx.dll";
    [DllImport(Dll)] public static extern uint FT_CreateDeviceInfoList(out uint count);
    [DllImport(Dll)] public static extern uint FT_Open(int index, out IntPtr handle);
    [DllImport(Dll)] public static extern uint FT_Close(IntPtr handle);
    [DllImport(Dll)] public static extern uint FT_ResetDevice(IntPtr handle);
    [DllImport(Dll)] public static extern uint FT_SetBaudRate(IntPtr handle, uint baud);
    [DllImport(Dll)] public static extern uint FT_SetDataCharacteristics(IntPtr handle, byte bits, byte stopBits, byte parity);
    [DllImport(Dll)] public static extern uint FT_SetFlowControl(IntPtr handle, ushort flow, byte xon, byte xoff);
    [DllImport(Dll)] public static extern uint FT_ClrRts(IntPtr handle);
    [DllImport(Dll)] public static extern uint FT_Purge(IntPtr handle, uint mask);
    [DllImport(Dll)] public static extern uint FT_SetBreakOn(IntPtr handle);
    [DllImport(Dll)] public static extern uint FT_SetBreakOff(IntPtr handle);
    [DllImport(Dll)] public static extern uint FT_Write(IntPtr handle, byte[] buffer, uint bytes, out uint written);
}

// Sends the DMX signal, and takes the channel levels from pages over WebSocket.
//
// Protocol, on ws://127.0.0.1:PORT/ :
//   page -> helper: a binary message of 1 to 512 bytes. Byte n is the level (0-255) of channel n+1.
//                   Channels past the end of the message are set to 0.
//   helper -> page: a text message {"dongle":true,"version":"dmx-helper-v2","rate":33} (dongle false when it
//                   has none, version "" when it has none; rate is the frames really sent per second, -1 until
//                   the first second has gone by), on connecting, whenever the dongle changes, and every second.
//   When the last page disconnects, every channel goes to 0.
public static class DmxHelper
{
    const int Channels = 512;
    const int FrameMs = 30; // A frame takes 22.6 ms to send, so about 33 per second.
    static readonly byte[] levels = new byte[Channels];
    static readonly object gate = new object();
    static readonly List<WebSocket> clients = new List<WebSocket>();
    static volatile bool running;
    static volatile bool dongle;
    static long frames; // Frames sent so far: counted by the sender, read by the reporter.
    static volatile int rate = -1; // Frames per second over the last second, -1 until it is known.
    static readonly object say = new object(); // A socket takes one send at a time.
    static HttpListener listener;
    static Thread sender;
    static string[] allowed;
    static string version = "";
    static bool stopped;

    // Windows calls this on Ctrl+C, closing the window, logging off and shutting down.
    delegate bool ConsoleHandler(uint type);
    static ConsoleHandler handler; // Kept in a field so it isn't collected while Windows can still call it.
    [DllImport("kernel32.dll")] static extern bool SetConsoleCtrlHandler(ConsoleHandler handler, bool add);

    [DllImport("winmm.dll")] static extern uint timeBeginPeriod(uint ms);
    [DllImport("winmm.dll")] static extern uint timeEndPeriod(uint ms);

    // Throws if the port is already taken.
    public static void Start(int port, string[] allowedOrigins, string helperVersion)
    {
        version = helperVersion;
        allowed = allowedOrigins;
        stopped = false; // The script may be run again in the same PowerShell.
        handler = OnConsoleEvent;
        try { SetConsoleCtrlHandler(handler, true); } catch (Exception) { } // No console: nothing to catch.
        try { timeBeginPeriod(1); } catch (Exception) { } // Sleeps of 1 ms really take 1 ms.
        listener = new HttpListener();
        listener.Prefixes.Add("http://127.0.0.1:" + port + "/");
        listener.Start();
        running = true;
        sender = new Thread(SendLoop);
        sender.IsBackground = true;
        sender.Priority = ThreadPriority.AboveNormal;
        sender.Start();
        Thread server = new Thread(AcceptLoop);
        server.IsBackground = true;
        server.Start();
        Thread reporter = new Thread(ReportLoop);
        reporter.IsBackground = true;
        reporter.Start();
    }

    static bool OnConsoleEvent(uint type)
    {
        // 2 = window closed, 5 = log off, 6 = shut down. Black out now: Windows ends the process right after.
        // Ctrl+C is left to the script, whose finally block calls Stop.
        if (type == 2 || type == 5 || type == 6) Stop();
        return false;
    }

    // Blacks out the lights, and lets go of the dongle. Safe to call more than once.
    public static void Stop()
    {
        lock (gate)
        {
            if (stopped) return;
            stopped = true;
            Array.Clear(levels, 0, Channels);
        }
        Thread.Sleep(150); // Long enough for a last frame of zeros to go out.
        running = false;
        try { listener.Close(); } catch (Exception) { }
        if (sender != null) sender.Join(2000);
        try { timeEndPeriod(1); } catch (Exception) { }
    }

    static void SetDongle(bool value)
    {
        if (dongle == value) return;
        dongle = value;
        Console.WriteLine(value ? "Dongle found: sending DMX." : "No dongle: plug in the OpenDMX dongle.");
        SayToAll();
    }

    static void SayToAll()
    {
        WebSocket[] all;
        lock (clients) { all = clients.ToArray(); }
        foreach (WebSocket ws in all)
        {
            try { Say(ws); } catch (Exception) { }
        }
    }

    // Tells one page the state. Blocks for at most a second, and never while another send is going.
    static void Say(WebSocket ws)
    {
        // The rate is a whole number, so the text is the same on a PC set to any language.
        byte[] message = Encoding.ASCII.GetBytes("{\"dongle\":" + (dongle ? "true" : "false") + ",\"version\":\"" + version + "\",\"rate\":" + (dongle ? rate : 0) + "}");
        lock (say)
        {
            ws.SendAsync(new ArraySegment<byte>(message), WebSocketMessageType.Text, true, CancellationToken.None).Wait(1000);
        }
    }

    // Once a second: how many frames really went out, told to every page. Apart from the sender, so a slow
    // page can never hold up a frame.
    static void ReportLoop()
    {
        Stopwatch clock = Stopwatch.StartNew();
        long lastFrames = Interlocked.Read(ref frames);
        long lastTime = 0;
        while (running)
        {
            Thread.Sleep(1000);
            long now = clock.ElapsedMilliseconds;
            long count = Interlocked.Read(ref frames);
            if (now > lastTime) rate = (int)Math.Round((count - lastFrames) * 1000.0 / (now - lastTime));
            lastFrames = count;
            lastTime = now;
            SayToAll();
        }
    }

    // The microseconds are waited out by looping: Sleep is far too coarse for the break.
    static void Spin(double microseconds)
    {
        long ticks = (long)(microseconds * Stopwatch.Frequency / 1000000.0);
        long start = Stopwatch.GetTimestamp();
        while (Stopwatch.GetTimestamp() - start < ticks) Thread.SpinWait(20);
    }

    static IntPtr Open()
    {
        uint count;
        if (D2xx.FT_CreateDeviceInfoList(out count) != 0 || count == 0) return IntPtr.Zero;
        IntPtr handle;
        if (D2xx.FT_Open(0, out handle) != 0) return IntPtr.Zero;
        // DMX is 250000 baud, 8 data bits, 2 stop bits, no parity.
        bool ok = D2xx.FT_ResetDevice(handle) == 0
            && D2xx.FT_SetBaudRate(handle, 250000) == 0
            && D2xx.FT_SetDataCharacteristics(handle, 8, 2, 0) == 0
            && D2xx.FT_SetFlowControl(handle, 0, 0, 0) == 0
            && D2xx.FT_ClrRts(handle) == 0
            && D2xx.FT_Purge(handle, 3) == 0;
        if (!ok) { D2xx.FT_Close(handle); return IntPtr.Zero; }
        return handle;
    }

    // One frame: a break, a short mark, then the start code (0) and all 512 channels.
    static bool SendFrame(IntPtr handle, byte[] frame)
    {
        if (D2xx.FT_SetBreakOn(handle) != 0) return false;
        Spin(1000);
        if (D2xx.FT_SetBreakOff(handle) != 0) return false;
        Spin(200);
        uint written;
        return D2xx.FT_Write(handle, frame, (uint)frame.Length, out written) == 0 && written == frame.Length;
    }

    static void SendLoop()
    {
        byte[] frame = new byte[Channels + 1]; // The first byte is the start code, 0.
        IntPtr handle = IntPtr.Zero;
        Stopwatch clock = Stopwatch.StartNew();
        long next = 0;
        while (running)
        {
            try
            {
                if (handle == IntPtr.Zero)
                {
                    handle = Open();
                    if (handle == IntPtr.Zero) { SetDongle(false); Thread.Sleep(1000); continue; }
                    SetDongle(true);
                }
                lock (gate) { Buffer.BlockCopy(levels, 0, frame, 1, Channels); }
                if (!SendFrame(handle, frame))
                {
                    D2xx.FT_Close(handle); // Unplugged, or it stopped answering.
                    handle = IntPtr.Zero;
                    SetDongle(false);
                    continue;
                }
                Interlocked.Increment(ref frames);
            }
            catch (Exception) { SetDongle(false); Thread.Sleep(1000); continue; }
            next += FrameMs;
            long wait = next - clock.ElapsedMilliseconds;
            if (wait < 0) next = clock.ElapsedMilliseconds; // Fell behind: don't rush to catch up.
            else Thread.Sleep((int)wait);
        }
        if (handle != IntPtr.Zero) D2xx.FT_Close(handle);
    }

    static void AcceptLoop()
    {
        while (running)
        {
            HttpListenerContext ctx;
            try { ctx = listener.GetContext(); } catch (Exception) { return; }
            // Only the pages in the list may connect. Browsers always send Origin. The Host check stops
            // a web page from reaching this through a name that points at this computer.
            string origin = ctx.Request.Headers["Origin"];
            string host = ctx.Request.UserHostName ?? "";
            bool good = ctx.Request.IsWebSocketRequest
                && origin != null && Array.IndexOf(allowed, origin) >= 0
                && (host.StartsWith("127.0.0.1:") || host.StartsWith("localhost:"));
            if (!good)
            {
                ctx.Response.StatusCode = 403;
                ctx.Response.Close();
                continue;
            }
            Task.Run(() => Serve(ctx));
        }
    }

    static async Task Serve(HttpListenerContext ctx)
    {
        WebSocket ws = null;
        try
        {
            HttpListenerWebSocketContext context = await ctx.AcceptWebSocketAsync(null);
            ws = context.WebSocket;
            lock (clients) { clients.Add(ws); }
            Console.WriteLine("Page connected.");
            Say(ws);
            byte[] buffer = new byte[1024];
            bool tooLong = false; // true while the pieces of a message longer than the buffer go by
            while (ws.State == WebSocketState.Open)
            {
                WebSocketReceiveResult result = await ws.ReceiveAsync(new ArraySegment<byte>(buffer), CancellationToken.None);
                if (result.MessageType == WebSocketMessageType.Close)
                {
                    // Answer the page's close, so it sees a normal close and not an error.
                    try { await ws.CloseOutputAsync(WebSocketCloseStatus.NormalClosure, "", CancellationToken.None); } catch (Exception) { }
                    break;
                }
                if (!result.EndOfMessage) { tooLong = true; continue; } // Longer than the buffer: ignore all of it.
                bool use = !tooLong && result.MessageType == WebSocketMessageType.Binary && result.Count <= Channels;
                tooLong = false;
                if (use)
                {
                    lock (gate)
                    {
                        Array.Clear(levels, 0, Channels);
                        Buffer.BlockCopy(buffer, 0, levels, 0, result.Count);
                    }
                }
            }
        }
        catch (Exception) { }
        finally
        {
            bool last;
            lock (clients) { if (ws != null) clients.Remove(ws); last = clients.Count == 0; }
            if (ws != null) { Console.WriteLine("Page disconnected."); try { ws.Dispose(); } catch (Exception) { } }
            if (last) lock (gate) { Array.Clear(levels, 0, Channels); }
        }
    }
}
'@

if (-not ('DmxHelper' -as [type])) {
  $references = if ($PSVersionTable.PSEdition -eq 'Core') {
    'System.Net.HttpListener', 'System.Net.WebSockets', 'System.Net.Primitives', 'System.Collections', 'System.Collections.Specialized', 'System.Threading', 'System.Threading.Thread', 'System.Diagnostics.Debug', 'System.Runtime.InteropServices', 'System.Console', 'System.Linq', 'System.Memory'
  } else { 'System' }
  Add-Type -TypeDefinition $source -ReferencedAssemblies $references
}

# The version ends up inside JSON: nothing but a tag name is let through.
if ($Version -notmatch '^[A-Za-z0-9._-]{1,40}$') { $Version = '' }

try { [DmxHelper]::Start($Port, $Origins, $Version) } catch {
  Write-Host "Could not start on port ${Port}: $($_.Exception.Message)"
  Write-Host 'Is the helper already running in another window?'
  return
}

Write-Host "DMX helper running on ws://127.0.0.1:$Port. Leave this window open. Close it, or press Ctrl+C, to stop."
try {
  while ($true) { Start-Sleep -Seconds 1 }
} finally {
  [DmxHelper]::Stop()
}
