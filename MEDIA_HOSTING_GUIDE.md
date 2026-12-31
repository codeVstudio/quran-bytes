# Self-Hosting Media Guide — Quran Bytes (Fonts, SVG, MP3)

How to host **fonts**, **SVGs**, and **MP3s** on your private server (`https://YOUR-SERVER-URL`), plus how to download and store the MP3 files.

> **CORS & MIME types (required on your private server):**
> - Header: `Access-Control-Allow-Origin: *`
> - `.woff2` → `font/woff2`
> - `.ttf` → `font/ttf`
> - `.svg` → `image/svg+xml`
> - `.mp3` → `audio/mpeg` *(enable HTTP `Range` requests so audio seeking works)*
> - `.opus` → `audio/ogg` *(used for Hugging Face per-ayah Opus audio)*
> - `.json` → `application/json` *(word-timing sidecar files)*

---

## Folder Layout

```text
media/
├── fonts/
│   ├── qcf-v2/
│   │   └── p1.woff2 ... p604.woff2
│   ├── indopak/
│   │   ├── 1.woff2
│   │   └── 1.ttf
│   ├── warsh/
│   │   ├── warsh.10.woff2
│   │   └── warsh.10.ttf
│   ├── qaloon/
│   │   ├── qaloon.10.woff2
│   │   └── qaloon.10.ttf
│   ├── doori/
│   │   ├── doori.9.woff2
│   │   └── doori.9.ttf
│   ├── shouba/
│   │   ├── shouba.8.woff2
│   │   └── shouba.8.ttf
│   └── soosi/
│       ├── soosi.9.woff2
│       └── soosi.9.ttf
├── legacy-pages/
│   └── svg/
│       ├── hafs-kfqc/001.svg ... 604.svg
│       ├── warsh-kfqc/001.svg ... 604.svg
│       ├── qalon-kfqc/001.svg ... 604.svg
│       ├── douri-kfqc/001.svg ... 604.svg
│       └── shubah-kfqc/001.svg ... 604.svg
└── audio/
    ├── ayah/
    │   └── {ReciterFolder}/mp3/{SSS}{AAA}.mp3    # e.g. Alafasy/mp3/001001.mp3
    ├── hf-opus/
    │   └── {HfFolder}/Verses/{SSS}/
    │       ├── {SSS}.json                        # Forced-aligned word timings (1-based wordIndex)
    │       └── {SSS}{AAA}.opus                   # e.g. 007/007001.opus
    └── surah/
        └── {ReciterSlug}/{SSS}.mp3               # e.g. sudais/001.mp3
```

---

## 1. What to Do With Your Font & SVG Files

Your fonts and SVGs are **already downloaded locally** inside `public/media/` (and ignored by Git):
- **Fonts (`public/media/fonts/`, ~95 MB):** 604 QCF v2 per-page `.woff2` files + 12 riwayah fonts (`.woff2` & `.ttf`).
- **SVGs (`public/media/legacy-pages/svg/`):** 5 × 604 Mushaf SVGs (`001.svg`–`604.svg`). *(Legacy/inactive right now — all 7 editions render via QCF v2 or typeset fonts.)*

### For local development
Nothing else to do — the app already checks `/media/...` first and falls back to the CDNs if a file is missing.

### For deploying to your private server / production
1. **Do not** leave `public/media/` (~1.75 GB) inside `public/` during `vite build` for hosts like Vercel, because Vite copies everything in `public/` into `dist/`.
2. **Upload** `public/media/fonts/` and (if you want them archived/available) `public/media/legacy-pages/svg/` to your private server keeping the exact folder layout and case-sensitive filenames above.
   - Serve them at `https://YOUR-SERVER-URL/media/fonts/...` and `https://YOUR-SERVER-URL/media/legacy-pages/svg/...`
   - Ensure `Access-Control-Allow-Origin: *` and correct MIME types (listed at the top).
3. **Set one environment variable** in your `.env` (or Vercel / host environment settings) — no code edits needed:
   ```env
   # Fonts, data, and legacy SVGs (defaults to /media when unset; falls back to CDNs automatically)
   VITE_MEDIA_BASE_URL=https://YOUR-SERVER-URL/media

   # Optional: once you upload ayah-by-ayah MP3s to your server
   VITE_AUDIO_BASE_URL=https://YOUR-SERVER-URL/media/audio/ayah
   ```
   Handled centrally by [src/configs/media.config.ts](src/configs/media.config.ts), which powers:
   - **QCF v2 fonts (`p1.woff2`–`p604.woff2`):** [src/views/read/api/mushafQcfService.ts](src/views/read/api/mushafQcfService.ts)
   - **Riwayah fonts (`.woff2` & `.ttf`):** `loadTypesetFont()` in [src/views/read/api/mushafEditionTextService.ts](src/views/read/api/mushafEditionTextService.ts)
   - **SVGs (`001.svg`–`604.svg`):** [src/views/read/mushafEditions.ts](src/views/read/mushafEditions.ts)
   - **Ayah MP3s (`{ReciterFolder}/mp3/{SSS}{AAA}.mp3`):** [src/services/quranAudioApi.ts](src/services/quranAudioApi.ts)
4. **Move `public/media/` out of the repo** (or keep it locally ignored) once uploaded.

### Example Private Server Config (Nginx)
```nginx
location /media/ {
    alias /var/www/quran-bytes/media/;

    # Required for FontFace / fetch() from your frontend domain
    add_header Access-Control-Allow-Origin "*" always;
    add_header Accept-Ranges bytes;
    add_header Cache-Control "public, max-age=31536000, immutable";

    types {
        font/woff2        woff2;
        font/ttf          ttf;
        image/svg+xml     svg;
        audio/mpeg        mp3;
        audio/ogg         opus;
        application/json  json;
    }
}
```
*(On **Cloudflare R2 / AWS S3 / Backblaze B2**, upload the `media/` folder keeping the same keys, enable public read or signed URLs, and add a CORS rule allowing `GET` and `HEAD` with `AllowedOrigins: ["*"]` or your site domain and `ExposeHeaders: ["Accept-Ranges", "Content-Range", "Content-Length"]`.)*

### Quick Upload Example (`scp` / `rsync`)
```bash
# Fonts (~95 MB)
rsync -avz public/media/fonts/ user@YOUR-SERVER-IP:/var/www/quran-bytes/media/fonts/

# Legacy SVGs (optional)
rsync -avz public/media/legacy-pages/svg/ user@YOUR-SERVER-IP:/var/www/quran-bytes/media/legacy-pages/svg/

# MP3s (once downloaded)
rsync -avz media/audio/ user@YOUR-SERVER-IP:/var/www/quran-bytes/media/audio/
```

### Font & SVG Reference Table

| Asset | Server Path & Filename | Source URL |
|---|---|---|
| Hafs QCF v2 fonts | `/media/fonts/qcf-v2/p{1..604}.woff2` | `https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/p{1..604}.woff2` |
| Indo-Pak font | `/media/fonts/indopak/1.woff2` (+ `1.ttf`) | `https://cdn.jsdelivr.net/gh/quran8vs/IndoPak@main/fonts/1.woff2` |
| Warsh font | `/media/fonts/warsh/warsh.10.woff2` (+ `.ttf`) | `https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/warsh/font/warsh.10.woff2` |
| Qalun font | `/media/fonts/qaloon/qaloon.10.woff2` (+ `.ttf`) | `https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/qaloon/font/qaloon.10.woff2` |
| Al-Duri font | `/media/fonts/doori/doori.9.woff2` (+ `.ttf`) | `https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/doori/font/doori.9.woff2` |
| Shu'bah font | `/media/fonts/shouba/shouba.8.woff2` (+ `.ttf`) | `https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/shouba/font/shouba.8.woff2` |
| Al-Susi font | `/media/fonts/soosi/soosi.9.woff2` (+ `.ttf`) | `https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/soosi/font/soosi.9.woff2` |
| Hafs SVGs | `/media/legacy-pages/svg/hafs-kfqc/{001..604}.svg` | `https://cdn.quran.ws/svg/pages/v1.1.1/hafs-kfqc/{001..604}.svg` |
| Warsh SVGs | `/media/legacy-pages/svg/warsh-kfqc/{001..604}.svg` | `https://cdn.quran.ws/svg/pages/v1.1.1/warsh-kfqc/{001..604}.svg` |
| Qalun SVGs | `/media/legacy-pages/svg/qalon-kfqc/{001..604}.svg` | `https://cdn.quran.ws/svg/pages/v1.1.1/qalon-kfqc/{001..604}.svg` |
| Al-Duri SVGs | `/media/legacy-pages/svg/douri-kfqc/{001..604}.svg` | `https://cdn.quran.ws/svg/pages/v1.1.1/douri-kfqc/{001..604}.svg` |
| Shu'bah SVGs | `/media/legacy-pages/svg/shubah-kfqc/{001..604}.svg` | `https://cdn.quran.ws/svg/pages/v1.1.1/shubah-kfqc/{001..604}.svg` |

---

## 2. How to Download & Store MP3 Files

MP3s are **not** downloaded yet. Always use **3-digit zero-padded** numbers (`SSS` = `001`–`114`, `AAA` = `001`–`286`).

### Naming & Storage Paths

| Type | Server Path & Filename | Example |
|---|---|---|
| **Ayah-by-ayah** | `/media/audio/ayah/{ReciterFolder}/mp3/{SSS}{AAA}.mp3` | `/media/audio/ayah/Alafasy/mp3/002255.mp3` *(Surah 2, Ayah 255)* |
| **Bismillah** | `/media/audio/ayah/{ReciterFolder}/mp3/001001.mp3` | Used before Ayah 1 of all surahs except Surahs 1 & 9 |
| **Full-surah** | `/media/audio/surah/{ReciterSlug}/{SSS}.mp3` | `/media/audio/surah/sudais/001.mp3` *(Surah 1)* |

### A. Download Ayah-by-Ayah MP3s (from Quran.com API v4)

1. List the 12 ayah-by-ayah reciter IDs:
   ```text
   https://api.quran.com/api/v4/resources/recitations?language=en
   ```
   *(Common IDs: `7` = Mishari Alafasy, `3` = Sudais, `10` = Shuraym, `2` = AbdulBaset Murattal, `1` = AbdulBaset Mujawwad, `6` = Husary, `9` = Minshawi Murattal)*

2. Run this PowerShell script to download **every ayah** for a reciter (keeping the exact `{ReciterFolder}/mp3/{SSS}{AAA}.mp3` layout):
   ```powershell
   $recitationId = 7 # Change to any recitation ID from the list above
   $baseOut = "media/audio/ayah"

   1..114 | ForEach-Object {
     $surah = $_
     $api = "https://api.quran.com/api/v4/recitations/$recitationId/by_chapter/$surah?fields=url&per_page=300"
     $data = Invoke-RestMethod -Uri $api
     foreach ($file in $data.audio_files) {
       $rel = $file.url -replace '^/+', ''
       $url = if ($file.url -match '^https?://') { $file.url } else { "https://verses.quran.foundation/$rel" }
       $dest = Join-Path $baseOut $rel
       $dir = Split-Path $dest -Parent
       if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
       if (-not (Test-Path $dest)) { curl.exe -sSL -o $dest $url }
     }
     Write-Host "Downloaded Surah $surah"
   }
   ```

### B. Download Full-Surah MP3s (from MP3Quran API v3)

1. Find the reciter's `server` URL from:
   ```text
   https://www.mp3quran.net/api/v3/reciters?language=eng
   ```
2. Download all 114 surahs into `media/audio/surah/{ReciterSlug}/001.mp3`–`114.mp3`:
   ```powershell
   $server = "https://server11.mp3quran.net/sds/" # Replace with the reciter's moshaf.server URL (trailing slash)
   $slug = "sudais"                                # Folder name on your server
   $dir = "media/audio/surah/$slug"
   New-Item -ItemType Directory -Force -Path $dir | Out-Null

   1..114 | ForEach-Object {
     $pad = "{0:D3}" -f $_
     $dest = "$dir/$pad.mp3"
     if (-not (Test-Path $dest)) { curl.exe -sSL -o $dest "$server$pad.mp3" }
   }
   ```

### C. Hosting Per-Ayah `.opus` + Word-Timing `.json` (Hugging Face Layout)

The 12 non-Sudais Haramain imams stream from **`zaibihsn/Quranic-Recitation-Data`** (Apache-2.0) on Hugging Face using per-ayah `.opus` files plus per-surah word-timing JSON files:

```text
{HfFolder}/Verses/{SSS}/{SSS}{AAA}.opus
{HfFolder}/Verses/{SSS}/{SSS}.json
```

If you self-host these files, mirror that exact folder structure with `audio/ogg` and `application/json` MIME types plus HTTP `Range` support, and update the base URL inside `fetchHfVerseAudioByChapter` in [src/services/quranAudioApi.ts](src/services/quranAudioApi.ts).

### D. Point the App to Your Hosted MP3s
Once uploaded to `https://YOUR-SERVER-URL/media/audio/...`:
- **Ayah-by-ayah MP3s:** set `VITE_AUDIO_BASE_URL=https://YOUR-SERVER-URL/media/audio/ayah` in `.env` (read by [src/configs/media.config.ts](src/configs/media.config.ts) → [src/services/quranAudioApi.ts](src/services/quranAudioApi.ts)).
- **Fallback ayah URL (Alafasy):** update `buildAlafasyAyahUrl` in [src/views/read/api/mushafService.ts](src/views/read/api/mushafService.ts) if desired.
- **Full-surah MP3s:** update `buildMp3QuranSurahUrl` in [src/services/quranAudioApi.ts](src/services/quranAudioApi.ts) to map reciter folders/slugs to `https://YOUR-SERVER-URL/media/audio/surah/{ReciterSlug}/{SSS}.mp3`.
- **Important:** make sure your server supports HTTP **`Range`** requests (standard in Nginx, Apache, Caddy, S3/R2, Cloudflare) so progress-bar seeking works properly.
