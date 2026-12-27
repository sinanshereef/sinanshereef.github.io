# Sinan Shereef — Portfolio · Issue 01

**The Human Layer** — a one-of-a-kind, editorial-grade portfolio for Sinan Shereef, AI / ML Engineer (Kerala, India). Designed like a print magazine issue with two editions: **Day** (bone paper) and **Night** (obsidian ink), both shifting accent pigments section by section.

- **Live site:** <https://sinanshereef.github.io/> 
- **Stack:** hand-written HTML, CSS and vanilla JavaScript. No framework, no bundler, no runtime dependencies, no build step.
- **Résumé:** [`resume/Sinan_Shereef_Resume.pdf`](resume/Sinan_Shereef_Resume.pdf) (also `.docx`), generated from `scripts/generate_resume.py`.

---

## The issue

| # | Section | What lives there | Pigment (Day / Night) |
|---|---------|------------------|-----------------------|
| — | `#home` Cover | Masthead lockup, portrait with thermal **machine-view** lens, quick actions, IST open-to-work rail | Ember `#e84312` / `#ff5a22` |
| 01 | `#work` Selected systems | ReflectRAG (interactive control-flow trace), MalayalamTokenLens, LoRAForge, GridCast (API tabs), Wax Museum Challenge (Encore / Lab) | Saffron `#d17c0e` / `#ffb347` |
| 02 | `#about` The story | Portrait plates, signature, three working principles | Rosewood `#cf6047` / `#f08a72` |
| 03 | `#lookbook` Off the clock | Draggable editorial gallery, 5 plates, arrows + keyboard | Champagne `#ffd596` (night-scoped) |
| 04 | `#experience` The credits | Experience ledger, toolkit index, education | Oxblood `#9c3526` / `#d0624f` |
| 05 | `#contact` Open channel | Email + copy-to-clipboard, phone, quick routes | Crimson `#ff5f55` (night-scoped) |

The full stop between sections is a dry **ticker band** (_"AI THAT SHOWS ITS WORK — HUMAN ↔ MACHINE — RAG — TOOL USE — FINE-TUNING — VISION —"_) whose skew responds to scroll velocity.

## Signature details

- **Cover masthead** — giant `Sinan` with an italic `Shereef` tucked under its right shoulder; stacks centred on phones.
- **Machine view** — hover / tap the cover portrait to sweep a thermal reticle over the human portrait; pin it on touch or keyboard.
- **3D project motifs** (`project-vfx.js`) — five original, dependency-free perspective scenes drawn on 2D canvas, one per project:
  1. **ReflectRAG** — _Reflection gyroscope_: tilted evidence orbits and nodes looping a warm core.
  2. **MalayalamTokenLens** — _Split-token ring_: a few wide tiles against a long arc of narrow tiles.
  3. **LoRAForge** — _Adapter manifold_: a frozen base lattice with a small glowing low-rank patch.
  4. **GridCast** — _Circuit flythrough_: a camera flying a closed 3D circuit with pylons and speed gates.
  5. **Wax Museum Challenge** — _Pose dojo_: two wireframe armatures mirroring each other inside scan rings.
  All five share a single `requestAnimationFrame` loop that only runs while a scene is visible, pause automatically off-screen, cap DPR at 1.75, react to the pointer, and render a static frame under `prefers-reduced-motion`.
- **Editorial motion** — word-by-word kinetic headline rises, cover scroll-out (`--cvp`), velocity-skewed ticker, 3D-rotate `.look` reveals, magnetic buttons, difference-blend cursor, panel tilt + glare, and a circular View-Transition theme wipe.
- **Section pigments** — `--accent`, `--accent-hi`, `--accent-text` and `--accent-deep` are registered with `@property <color>` and transition on `body` (0.9 s) when `html[data-section]` changes as you scroll. In-section elements (eyebrows, italic headline words, active nav pill, progress bar, focus ring, selection, link hovers) repaint with the pigment; a soft-light `.ambient` wash tints each section.
- **Day / Night editions** — `data-theme` on `<html>`, saved to `localStorage` under `sinan-theme`, follows the OS only until the visitor chooses, and updates `<meta name="theme-color">`.
- **Functional content kept intact** — ReflectRAG trace (cited answer + "I don't know" abstain paths), GridCast endpoint tabs (`/predict`, `/predict-race`, `/predict-file`, `/drivers`, `/teams`, `/health` as described endpoint docs), Lookbook (buttons, drag, `←/→/Home/End`), copy email, IST clock, résumé PDF + DOCX.

## Accessibility & resilience

- Skip link, single `<main>`, labelled landmarks, logical heading order.
- Accessible tablist for GridCast (roving `tabindex`, `aria-selected`, Arrow/Home/End), native `<dialog>` menu with `Escape`, scroll lock and focus restored to the opener.
- `prefers-reduced-motion`: preloader removed, reveals/kinetic text shown immediately, ticker stopped, canvases paint a single static frame, cover parallax and trace timings collapse to instant.
- **No-JS fallback** (`.no-js`): all copy, projects, gallery cards, artwork and links remain visible; non-functional JS-only controls are hidden; header gets an opaque background.
- **axe-core 4.x:** **0 violations** across dark/light × 1440 px / 390 px (reduced-motion) runs. See [`docs/QA_REPORT.md`](docs/QA_REPORT.md).
- Works from 320 px to 1920 px with no horizontal overflow (verified across 10 widths × 2 themes).

## Project structure

```
sinan-portfolio/
├── index.html              # all content + metadata (OG/Twitter, favicon, preloads)
├── styles.css              # design tokens, pigments, editorial layout, motion, responsive, print
├── main.js                 # preloader, theme, header/nav, menu, reveals, kinetic type,
│                           # ticker, lens, tilt, RAG trace, API tabs, lookbook, copy, clock
├── hero-vfx.js             # cover dust canvas
├── project-vfx.js          # 5-scene 3D canvas engine for the projects + controller
├── assets/
│   ├── favicon.svg
│   ├── fonts/              # self-hosted Bodoni Moda, Instrument Serif, Archivo, DM Mono, Noto Sans Malayalam
│   └── images/             # portraits, backdrops, og-cover.jpg (1200×630)
├── resume/
│   ├── Sinan_Shereef_Resume.pdf
│   └── Sinan_Shereef_Resume.docx
├── scripts/
│   └── generate_resume.py  # python-docx → LibreOffice → PDF (also pdftotext smoke check)
├── docs/
│   ├── DESIGN_RESEARCH.md  # igloo.inc / REA research notes + what was adapted originally
│   └── QA_REPORT.md        # judge scorecard, test evidence, limits, open questions
├── .nojekyll               # serve static files as-is on GitHub Pages
└── README.md
```

## Run locally

```bash
cd sinan-portfolio
python3 -m http.server 4173
# open http://localhost:4173/
```

Any static file server works. There is nothing to install or compile.

## Editing

| To change… | Edit |
|---|---|
| Copy, links, projects, metadata | `index.html` |
| Colours, pigments, type, layout, motion | `styles.css` — tokens at the top, section pigments at lines ~134–160, accent skin block before `KEYFRAMES` |
| Scroll trace, tabs, lookbook, lens, theme | `main.js` (sections 1–15) |
| 3D project scenes | `project-vfx.js` (`drawRag`, `drawToken`, `drawLora`, `drawGrid`, `drawWax`) |
| Cover dust | `hero-vfx.js` |
| Résumé | `scripts/generate_resume.py`, then `python3 scripts/generate_resume.py` (needs `python-docx`, `libreoffice`, `pdftotext`) |

**After deploying to a different domain**, make these absolute in `index.html`: `og:image`, `twitter:image` and add `og:url` + `<link rel="canonical">`. They are already set for `https://sinanshereef.github.io/`.

## Deploying

The site is a plain static folder and is already wired for **GitHub Pages** at `https://sinanshereef.github.io/` (user site repo `sinanshereef/sinanshereef.github.io`, branch `main`, root). Any other static host (Cloudflare Pages, Netlify Drop, Vercel) also works — publish the folder as-is, no build command.

## Credits & ownership

Design, code, motion and 3D scenes are original work created for this portfolio. Reference sites (`igloo.inc`, `morluto/rea`) were studied for technique only — no code, shaders, models, textures, fonts or assets were copied. Full notes in [`docs/DESIGN_RESEARCH.md`](docs/DESIGN_RESEARCH.md).

© 2026 Sinan Shereef. Built from scratch — no template.
