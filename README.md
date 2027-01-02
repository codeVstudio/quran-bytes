# Quran Bytes

A modular React 18 + TypeScript + Vite application for a free, open-source, ad-free Islamic learning platform.

## Key Features

### Digital Multi-Riwayah Mushaf Reader (`/read`)
- **7 Mushaf Editions:** Madinah Uthmani – Hafs (QCF v2 per-page fonts), Indo-Pak – Hafs (Nastaliq), Maghribi – Warsh, Qalun – Nafi‘, Sudanese – Al-Duri, Shu'bah – Asim, and Al-Susi – Abu Amr.
- **Integrated Yassarnal Qur’an Primer:** Toggle directly between the Holy Qur’an and **Qa‘idah Yassarnal-Qur’ān** inside `/read` using the expanding **`اب`** button (also accessible via `/read?mode=yassarnal`). Switching hides the audio bar, swaps the header, live search, **Settings** (Lesson selector), and **Bookmarks**, matches the `815 × 1141` page ratio, and uses a targeted SVG tone curve (`feComponentTransfer`) to darken only the muted English notes without altering Arabic ink.
- **Always-Visible Ayah-by-Ayah Audio Player:**
  - **13 current imams of the Two Holy Mosques** — all with per-ayah audio and real forced-aligned millisecond word timestamps:
    - *Masjid al-Haram (Makkah — 5):* Abdur-Rahman as-Sudais *(Quran.com v4)*, Maher Al-Muaiqly, Yasser Al-Dosari, Abdullah Awad Al-Juhany, Badr Al-Turki.
    - *Masjid an-Nabawi (Madinah — 8):* Ali Al-Hudhaify, Abdulmohsen Al-Qasim, Salah Al-Budair, Abdulbari Al-Thubaity, Abdullah Al-Buaijan, Ahmad Talib bin Humaid, Abdullah Al-Qarafi, Muhammad Burhaji.
  - *(Note: Bandar Baleelah is currently excluded because the upstream Hugging Face dataset clips are corrupted at 0–310 ms.)*
  - **Word-by-word pop-out** and **continuous golden ayah highlight ribbon** synced in real time across all 7 editions.
  - **Mid-ayah drag-to-select range playback** (including cross-ayah ranges) with a single continuous gold underline: click-and-drag on desktop, or **hold (280 ms) & drag** on mobile/touch.
  - **Seamless imam switching** that resumes at the exact ayah and word.
  - Compact Surah-to-Surah / Ayah-to-Ayah **Range** menu with loop support, speed control, repeat modes, and previous/next ayah & chapter buttons.
- **Bookmarks & Navigation:**
  - Click any **ayah number** to bookmark it with a crisp emerald green underline (persisted via Redux).
  - Click the subtle top-corner **silk page ribbon** (`45%` resting opacity) to save pages.
  - Top-right expanding **Bookmarks** popover (Ayahs & Pages tabs with click-to-jump and remove) and **Settings** popover (floating themed parchment/gold/emerald `ThemedSelect` dropdowns for Mushaf, Surah, Juz, or Yassarnal Lesson).
  - Live debounced **search-as-you-type** for verses, Surahs, `surah:ayah` references, page numbers, and Yassarnal lessons.
  - Theme-matched hover tooltips across page controls, ayahs, and ribbons, plus a subtle geometric Islamic star-lattice backdrop (`16%` opacity, `multiply` blend).
- **Shared Expanding Back Button:** Smooth circular `←` pill that expands on hover/focus to reveal **Back to Explore** (or **Back to Home**) across all views (`platform.css`).

### Additional Views
- **Quran Translation** (`/translation`), **Duas & Hadith** (`/dua-hadith`), **Zikr** (`/zikr`), **Prophets** (`/prophets`), **AI Assistant** (`/assistant`), **Explore** (`/get-started`), **Memorize**, **About**, **Vision**, **Contact**, **Profile**, **Auth**, and **Legal** pages.

## Tech Stack

- **Framework & Language:** React 18, TypeScript 5, Vite 5
- **Routing:** React Router DOM v6 (`BrowserRouter`, route guards, lazy secondary routes)
- **State & Networking:** Redux Toolkit, Redux Persist, RTK Query (`RtkQueryService`), Axios (`BaseService` / `ApiService`)
- **Styling & UI:** Tailwind CSS v3 (`@tailwindcss/typography`), editorial parchment/emerald/gold design tokens, React Icons
- **Forms & Validation:** Formik + Yup
- **Animations & Motion:** GSAP (`ScrollTrigger`) + Framer Motion
- **i18n & Dates:** i18next, `react-i18next`, Day.js
- **Tooling:** ESLint (`@typescript-eslint`), Prettier

## Scripts

```bash
npm install
npm run dev       # Start local Vite dev server (port 8443)
npm run lint      # Run ESLint across src/ with --max-warnings 0
npm run format    # Format src/ with Prettier
npm run build     # Type-check with tsc and build dist/ via Vite
npm run preview   # Preview built dist/
```

> **Windows PowerShell note:** If `npm` fails with a `PSSecurityException` on `npm.ps1`, use `npm.cmd` (or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`).

## Self-Hosting Media

See [MEDIA_HOSTING_GUIDE.md](./MEDIA_HOSTING_GUIDE.md) for hosting **fonts**, **legacy SVGs**, and **MP3 audio** on a private server. Local media folders (`media/` and `public/media/`) are gitignored. Configure custom endpoints with:

```env
VITE_MEDIA_BASE_URL=https://YOUR-SERVER-URL/media
VITE_AUDIO_BASE_URL=https://YOUR-SERVER-URL/media/audio/ayah
```

## Project Structure

```text
├── index.html
├── MEDIA_HOSTING_GUIDE.md
├── package.json
├── vite.config.ts
├── public/
│   ├── data/
│   ├── duas/
│   ├── img/
│   ├── yassarnal/
│   ├── favicon.svg
│   └── manifest.json
└── src/
    ├── App.tsx
    ├── main.tsx
    ├── index.css
    ├── assets/          # Styles (platform.css) & bundled images (read-pattern-bg.jpg)
    ├── components/      # Shared layouts, Header, Footer, route guards, UI primitives
    ├── configs/         # app.config.ts, media.config.ts, navigation & route configs
    ├── constants/
    ├── data/
    ├── locales/
    ├── services/        # quranAudioApi.ts, HTTP & RTK Query services
    ├── store/           # Redux Toolkit slices (incl. studySlice bookmarks & reading state)
    ├── utils/
    └── views/
        ├── Views.tsx
        ├── about/
        ├── assistant/
        ├── auth/
        ├── contact/
        ├── getInvolved/
        ├── getStarted/
        ├── home/
        ├── legal/
        ├── memorize/
        ├── pages/
        ├── practice/    # DuaHadithView, ZikrView
        ├── profile/
        ├── prophets/
        ├── read/        # ReadQuranView, MushafBook, MushafQcfPage, MushafTypesetPage,
        │                # QuranAudioPlayer, AudioRangePanel, ReciterPicker, ThemedSelect
        ├── understand/  # QuranTranslationView
        ├── vision/
        └── yassarnal/   # Shared YassarnalBook, yassarnalCatalog, yassarnalMushaf.css
```

## Credits & Data Sources

- **Quran.com v4 API:** QCF v2 fonts and glyphs, verse metadata/page maps, and Abdur-Rahman as-Sudais ayah audio with word segments.
- **`zaibihsn/Quranic-Recitation-Data` (Hugging Face, Apache-2.0):** Per-ayah `.opus` audio and forced-aligned millisecond word timestamps for the other 12 current Haramain imams.
- **MP3Quran.net v3 API:** Reciter directory and fallback stream metadata.
- **AlQuran Cloud API:** Translation editions and supporting verse data.

## Before Launch

- Connect `#updates-form` and `#contribute-form` (marked `TODO`) to your opt-in mailing/submission endpoint via `src/configs/endpoint.config.ts` and `src/views/getInvolved/api/getInvolvedApi.ts`.
- Move `public/media/` out of `public/` (or upload to your private server) before running `vite build` for static hosts like Vercel.
- Verify source editions, translation attributions, and repository URLs.
