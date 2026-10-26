# Aftermovie hero video – implementation guide

## Files

| File | Size | Purpose |
|---|---|---|
| `hero-av1.mp4` | ~20 MB | 1080p AV1 (10-bit), visually identical to the original (VMAF ~97). |
| `hero-poster.jpg` | ~0.15 MB | Still frame shown instantly while the video loads. |

All videos have **no audio track** (nothing extra is sent to the client) and have `faststart`, so playback begins before the file has fully downloaded.
The clip is a 30 second loop taken from 1:40–2:10 of `Kampsax_lørdag_fest_aftermovie.mp4`.

## 1. Upload

Put the two media files in your site's static/media folder, e.g. `/media/`, and replace the old `aftermovie-compressed.mp4`.

## 2. HTML

```html
<video class="hero-video" autoplay muted loop playsinline preload="metadata"
       poster="/media/hero-poster.jpg">
  <source src="/media/hero-av1.mp4" type='video/mp4; codecs="av01.0.08M.10"'>
</video>
```

- There is deliberately no fallback: browsers without AV1 support (older ones) show only the poster image.
- `muted` and `playsinline` are **required**, or browsers (especially iOS Safari) block autoplay.
- `poster` is shown until the first frame is ready.

## 3. CSS (full-bleed background)

```css
.hero { position: relative; overflow: hidden; }

.hero-video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;   /* fills the hero without stretching */
  z-index: -1;
}
```

## 4. Optional: save bandwidth on mobile / slow connections / reduced motion

```html
<script>
  const v = document.querySelector('.hero-video');
  const c = navigator.connection;
  const saveData = c && (c.saveData || /2g/.test(c.effectiveType));
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (saveData || reduceMotion) {
    v.removeAttribute('autoplay');
    v.pause();
    v.preload = 'none';   // poster only
  }
</script>
```

## 5. Hosting tips

- The host must support HTTP range requests (nearly all do), so the video can start before it finishes downloading.
- Serve with long cache headers, e.g. `Cache-Control: public, max-age=31536000`, and rename the files if you ever replace them.
- A CDN (Cloudflare, Bunny, etc.) in front of `/media/` helps load speed noticeably.

## 6. Re-making the clip (different section or quality)

Requires `ffmpeg`. Change `-ss` (start in seconds) and `-t` (length in seconds):

```powershell
$src = "Kampsax_lørdag_fest_aftermovie.mp4"

# AV1 (smallest). Lower CRF = better quality/bigger file (try 26-34).
ffmpeg -ss 100 -t 30 -i $src -an -c:v libsvtav1 -crf 30 -preset 4 -pix_fmt yuv420p10le -movflags +faststart hero-av1.mp4

# Poster from the first frame of the clip
ffmpeg -ss 100 -i $src -frames:v 1 -vf scale=1920:-2 -q:v 3 hero-poster.jpg
```

Tip: pick a section where the last frame looks similar to the first, so the loop doesn't visibly jump.

## Test results (30s sample vs original, VMAF; ~95+ is visually indistinguishable)

| Encode | Size | VMAF |
|---|---|---|
| Original (no audio) | 88.6 MB | n/a |
| H.264 CRF 18 | 98.6 MB | 99.1 |
| H.264 CRF 22 | 61 MB | 97.8 |
| H.264 CRF 26 | 28.5 MB | 92.0 |
| AV1 CRF 30 | 25.3 MB | 96.9 |
