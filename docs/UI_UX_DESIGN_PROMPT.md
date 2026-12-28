# Quran Bytes — UI/UX Design System Prompt

Use the prompt below whenever asking an AI agent to build or update pages inside **Quran Bytes** so every screen matches the company's signature **digital manuscript** UI/UX:

---

> Build/update this feature using **Quran Bytes' native Digital Manuscript UI/UX** — never use generic bright-green (`emerald-600`), cold white/slate SaaS cards, or neon gradients.
>
> **Palette (use existing CSS custom properties from `src/assets/styles/quran-bytes.css`):**
> - Canvas background: `--ivory` (`#f6f1e7`)
> - Card surface: warm parchment `#fbf8f1`, hovering to `#ffffff`
> - Secondary inset surface (table headers, callouts, TOC, infobox rows): `#f4efe4` / `#ece6d8`
> - Primary brand color: `--green` (`#0f3d2e`, deep forest emerald), hover `#17523e`
> - Accent gold: `--gold` (`#c2a15a`), readable gold label text: `--gold-text` (`#6e5320`)
> - Hairline borders: `--line` (`#d7d4c8`), card border `#c6ccba`, internal dividers `#e1e4d6`, hover border `var(--green)`
> - Primary text: `--ink` (`#0d1411`), body `#2b3328` / `#364034`, muted `--muted` (`#3e4738`)
> - Notice/warning/disclaimer boxes: `#f6efe0` fill with `3px` left border `var(--gold)` and `#d5c397` outline
>
> **Typography:**
> - Kickers: `.label` (`11px`, uppercase, `letter-spacing: 0.12em`, `Manrope`, `color: var(--gold-text)`)
> - Display / Section headings: `var(--serif)` (`Cormorant Garamond`), weight `400`, tight tracking (`-0.03em`), accent key words in italic `<em>` colored `var(--green)`
> - Body / UI controls: `var(--sans)` (`Manrope`)
> - Arabic text: `var(--arabic)` (`Amiri`), always `lang="ar" dir="rtl"`, generous line-height (`1.9–2.1`)
>
> **Layout & Component Patterns:**
> - Wrap every subpage in `<SubpageLayout>` (handles fixed header clearance, ivory canvas, and footer band).
> - Top bar: `.subpage-topbar` with `.back-link` (`← Back to ...`) and optional `.topbar-secondary-link` (`... ↗`).
> - Filter buttons: reuse `.pill-toggle-group` and `.pill-btn` (active `.is-active` fills `var(--green)` with white text).
> - Cards: `14px` radius, `1px solid #c6ccba`, subtle hover lift (`-2px`), hairline divider above `Read Story →` CTA footer.
> - Hero ornaments: minimal thin-stroke architectural arch / geometric star SVG in `var(--gold-text)` at `0.16–0.24` opacity.
> - Keep visual rhythm calm, spacious, reverent, and mobile-first.
