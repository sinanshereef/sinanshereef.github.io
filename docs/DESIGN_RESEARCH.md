# Design & Motion Research Notes

**Question:** how do the best interactive editorial sites make 3D and motion feel *crafted* rather than decorative — and what can this portfolio do in the same spirit, originally, without copying anything and without a build step?

**Method:** I studied the references as a designer would study a magazine: look closely, note the technique, then close the tab and design something that belongs to Sinan. No code, shaders, models, textures, fonts or assets from any reference were copied into this repository.

---

## 1. References studied

### igloo.inc — "digital studio as a 3D object"

**How it was inspected.** Through the open-source [REA](https://github.com/morluto/rea) CLI (`npx -y rea-agents@7.2.0`) attached to a headless Chromium session, plus a manual read of the saved production bundle for study only (never imported into the site).

| Evidence | Result |
|---|---|
| `list-browser-targets` | Target `https://www.igloo.inc/` observed; saved to `/tmp/opencode/rea/targets.json` |
| `analyze-web-bundle` (default) | Sources seen: `assets/App3D-d68cb154.js` (unavailable — deadline) and `assets/index-2e130bc1.js` (complete). 0 routes, 0 occurrences |
| `analyze-web-bundle` (`--analysis-timeout-ms 150000`) | `App3D-d68cb154.js` still unavailable: `resource_constraint`, reported as `javascript_member_mutation_alias_state_limit: 524288` |
| Saved bundle read-through (1.49 MB `App3D`) | Three.js (`WebGLRenderer` ×34, `BufferGeometry` ×36, `GLTFLoader` ×27, `ShaderMaterial` ×18, `KTX2Loader` ×18, `PerspectiveCamera`, `PointsMaterial`, `EffectComposer`), GSAP + `ScrollTrigger` |

**What I took from it (technique, not code):**
- One persistent 3D world that *reacts* to scroll and pointer, rather than many disconnected widgets.
- Compressed assets (KTX2/GLB) and post-processing are how a studio gets weightless-feeling 3D — and also why that approach is heavy and wrong for a personal site that must load fast on a mid-range phone.
- Evidence matters: REA explicitly reports *limits* ("REA does not execute captured JavaScript", the `resource_constraint` above). The honest note is part of the judgment.

**How this portfolio answers it differently:**
- Instead of one heavy WebGL world, each project gets its **own small 3D motif drawn in perspective on 2D canvas** — zero dependencies, ~34 KB of readable JavaScript, no textures, no shaders, instant start.
- All five motifs share **one `requestAnimationFrame` loop** that only runs while a scene is on screen (IntersectionObserver), matching the spirit of "always-on world" without the battery cost. DPR is capped at 1.75, pointer input tilts the camera, and `prefers-reduced-motion` freezes each scene on a composed still frame.

### REA — `morluto/rea` (correcting the earlier `morlusto/rea` typo)

- **What it is:** "Reverse Engineer Anything" — gives a coding agent evidence about how an app or site is built (functions, module relationships, requests), **with the limits of what it examined**. MIT licensed; shipped as the `rea-agents` npm package (7.2.0 at time of research).
- **What I took:** the *evidence-first* discipline used in `docs/QA_REPORT.md` (measured results, explicit limitations, no "looks done" claims), and its working principle that observing a technique is a starting point for building your own version.
- **What I did not take:** any REA code, prompts or output. REA was a measuring instrument here, not a template.

### Editorial & motion references (Landon Norris, print magazines, igloo.inc)

Technique-level cues only: a magazine-style masthead that behaves like a cover, kinetic headline lines, marquees with physical weight, bold accent colour that changes chapter by chapter, and small lens/scan interactions on portraits. The implementations here are original and built around Sinan's concept of **"The Human Layer"** — showing the human behind the model, and making the AI show its work.

---

## 2. What was built, and why

### 2.1 Section pigments — colour as narrative structure

Every chapter of the issue carries one warm pigment. Nothing blue, cobalt or lime; only ember, saffron, rosewood, champagne, oxblood, crimson — set against bone (Day) and obsidian (Night).

| Section | Day edition | Night edition | Rationale |
|---|---|---|---|
| Cover | Ember `#e84312` | `#ff5a22` | Heat of the studio sun disc behind the portrait |
| 01 Work | Saffron `#d17c0e` | `#ffb347` | Brass instruments, amber lab light |
| 02 Story | Rosewood `#cf6047` | `#f08a72` | Warmer, softer — the human chapter |
| 03 Lookbook | Champagne `#ffd596` | `#ffd596` | Gallery wall label gilt; section is night-scoped in both editions |
| 04 Credits | Oxblood `#9c3526` | `#d0624f` | Ledger, seal, ink stamp |
| 05 Contact | Crimson `#ff5f55` | `#ff5f55` | Open channel; night-scoped in both editions |

**Mechanism:** `--accent`, `--accent-hi`, `--accent-text` and `--accent-deep` are registered with `@property <color>` so they can transition smoothly. `main.js` (`updateActiveNav`) sets `html[data-section]`; CSS defines per-section values for light and dark; `body` transitions all four tokens over 0.9 s. One skin block near the end of `styles.css` repaints active nav pill, eyebrows, italic headline words, project numbers, company names, toolkit states, focus ring, selection and the progress bar. A fixed `.ambient` layer (soft-light, non-interactive) gently washes each section.

**Verified:** all 12 computed accents match the table above (6 sections × 2 editions). `--accent-text` contrast ratios range 4.66–13.84 on section surfaces; `on-accent` text on every accent pill ranges 4.75–13.97 (details in `QA_REPORT.md`).

### 2.2 The five 3D motifs (`project-vfx.js`)

Each scene is a *metaphor for how the project works*, rendered in a small hand-rolled 3D engine (perspective projection, camera yaw/pitch from pointer, depth-sorted glow sprites, cached radial gradients).

| Scene | Name | What it shows | Why it fits the project |
|---|---|---|---|
| ReflectRAG | **Reflection gyroscope** | Three tilted evidence orbits + nodes looping a warm core | The retrieve → grade → rewrite → generate loop that keeps circling until evidence is grounded |
| MalayalamTokenLens | **Split-token ring** | One arc of wide tiles vs. a longer arc of thin tiles | Fewer, larger tokens vs. token tax — the whole point of the lens |
| LoRAForge | **Adapter manifold** | Frozen base lattice with a small glowing low-rank patch hovering above it | Parameter-efficient fine-tuning: most of the model stays still, a small adapter does the work |
| GridCast | **Circuit flythrough** | Camera flying a closed 3D circuit with ribbon road, pylons and speed gates | A live race weekend moving through time around a circuit |
| Wax Museum | **Pose dojo** | Two wireframe armatures mirroring each other in scan rings over a floor grid | Two players mimicking a pose before the freeze timer |

**Controller behaviour:** canvases mount once, resize via `ResizeObserver`, start only when visible, sleep off-screen, step one static frame under reduced motion, and respect `devicePixelRatio` up to 1.75.

### 2.3 Motion inventory (all original)

| Technique | Where | How |
|---|---|---|
| Kinetic headline rise | Section titles & contact headline | `kineticType()` splits words into masked `.k-word__in` spans with 64 ms stagger; triggered by IntersectionObserver |
| Cover scroll-out | `#home` | `updateCoverExit()` writes `--cvp` (0–1); masthead, copy, figure and backdrop translate/scale/tilt out at different depths |
| Velocity ticker | Between Story and Lookbook | Pure CSS marquee; scroll delta adds a skew tilt through `--tick-skew`, eased back in a rAF loop |
| 3D look reveals | Work panels | `perspective: 1800px` parent, `.look.reveal` rotates in on Y/Z as they enter |
| Circular theme wipe | Day/Night toggle | View Transitions API clip-path circle from the button; graceful fallback to instant token swap |
| Thermal machine view | Cover portrait | Pointer-driven reticle with live "Scanning / Machine gaze / Locked" readout, keyboard pin, idle sweep |
| Magnetic buttons, custom cursor, tilt + glare | Across fine pointers | Disabled for coarse pointers and reduced motion |

### 2.4 What was deliberately **not** done

- No Three.js / GSAP / Lenis / Lottie or other third-party runtime — the whole site is dependency-free, so it loads reliably on free static hosting and ages well.
- No video backgrounds, no autoplaying sound, no custom loading screen that gates content.
- No copy of igloo.inc's scene, typography, copy, assets or shaders; no REA code.
- No blue/cobalt/lime palette drift — the thermal lens imagery stays in the warm amber/ember family already art-directed for the cover.

---

## 3. Evidence trail

Research artefacts saved outside the repository during the session:

- `/tmp/opencode/rea/targets.json` — REA browser target inventory for `https://www.igloo.inc/`
- `/tmp/opencode/rea/web-bundle.json`, `/tmp/opencode/rea/web-bundle-long.json` — REA `analyze-web-bundle` evidence (with the stated `resource_constraint` limit)
- `/tmp/opencode/igloo.html`, `/tmp/opencode/igloo-bundle.js`, `/tmp/opencode/igloo-app3d.js` — saved read-only copies for manual study
- `/tmp/opencode/rea-readme.md` — REA README (MIT)

These are study notes; none of them ship with the portfolio.
