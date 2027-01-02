# Architecture

## Overview

timx-site is a personal portfolio and developer tools site built with Next.js 16 (App Router) and React 19. It is a single-deployment Next.js application with no database. Most processing runs client-side in the browser; the LLM Pricing tool fetches OpenRouter model data client-side, the OG Preview tool uses a server action for server-side URL fetching, and the Gitropolis tool uses GitHub OAuth API routes plus a server action for authenticated GitHub data access.

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| UI | React 19, Tailwind CSS 4 |
| Language | TypeScript 6 (typechecked via tsgo / @typescript/native-preview) |
| Package manager | Bun 1 via mise |
| Pattern matching | ts-pattern 5 |
| Icons | lucide-react, inline SVG brand icons |
| Virtual list | @tanstack/react-virtual |
| Animation | motion 15 |
| 3D rendering | three 0.188 (@types/three) |
| Utilities | clsx, date-fns |
| Markdown rendering | react-markdown, remark-gfm |
| Code editor | CodeMirror 6 (@codemirror/view, @codemirror/state, @codemirror/lang-sql, @codemirror/commands, @codemirror/autocomplete) |
| Background removal | @imgly/background-removal |
| Linting | ESLint 9, Biome 2 |
| Component dev | Storybook 11 |
| Browser verification | playwright-core (devDependency, system Chromium) |

## Routing structure

```
/                          → Profile page (home)
/privacy                   → Privacy policy
/terms                     → Terms of service
/gitropolis                → Gitropolis (Townscaper-style 3D GitHub contribution town & heatmap)
/gitropolis/[username]     → Public shareable Gitropolis town & heatmap for a GitHub username
/developer                 → Developer tools index
/developer/bitwise-visualizer  → Bitwise Visualizer tool
/developer/json-viewer     → JSON Viewer tool
/developer/image-editor    → Image Editor tool
/developer/llm-usage       → LLM Pricing tool
/developer/db-explorer     → SQLite DB Explorer tool
/developer/og-preview      → OG Preview tool
/developer/black-screen    → Black Screen (pixel & dust checker) tool
/developer/openapi-viewer  → OpenAPI Viewer tool
/developer/markdown-formatter → Markdown Formatter tool
/developer/qr-stream          → QR Stream (file ↔ QR code stream) tool
/api/github/login          → GitHub OAuth authorize redirect (sets state cookie)
/api/github/callback       → GitHub OAuth token exchange (sets token cookie)
/api/github/logout         → Clears the Gitropolis token cookie
```

All developer tool routes are static (no dynamic segments). The LLM Pricing tool fetches OpenRouter data client-side, the OG Preview tool uses a server action for server-side URL fetching, the DB Explorer tool uses sql.js (WASM) in a Web Worker to parse SQLite files off the main thread, and the Gitropolis tool uses GitHub OAuth route handlers, server actions for authenticated and public GitHub contribution access, and a dynamic `/gitropolis/[username]` share route.

## Execution flow

### Home page (`/`)

1. `app/page.tsx` renders the `.profile-stage` wrapper with `CinematicBackdrop`, a `<main>` landmark wrapping the `Profile` Server Component, and an integrated full-width warm-ivory credits `<footer>` band (`max-w-6xl` inner row) with links to `/developer`, `/privacy`, `/terms`, and copyright.
2. `CinematicBackdrop` (`"use client"`) wraps the fixed doodle artwork (`maker-profile-background`) in a scroll-parallax layer driven by `motion/react` (`useScroll` + `useTransform`) and adds a golden-hour sunlight bloom plus a subtle top atmospheric sheen while honoring `prefers-reduced-motion`.
3. `Profile` stays a Server Component and wraps its 4-act open Sunlit Studio Stage in `CinematicMotionProvider` (`MotionConfig reducedMotion="user"`):
   - **Act I — Opening Sunlit Stage (`min-h-dvh`)**: a minimal top studio masthead (`/timx-logo.png`) and primary navigation (`Journey`, `Work`, `Tools`, `Connect`), a centered unboxed floating robot diorama (`HeroDioramaStage` with scroll-linked camera dolly and desktop mouse-only spring parallax tilt above a grounded elliptical shadow), a feathered bottom horizon mist veil (`.cinematic-horizon-veil`), and open cinema typography featuring a pure-CSS masked baseline title reveal (`Bricolage Grotesque` display font), bio, inline craft-area icons, primary terracotta-hover CTA to `/developer`, secondary `Follow the journey` anchor, and a fading `ScrollCue` targeting `#journey`.
   - **Act II — Starlight Blueprint & Ring-Style Inscription (`DoodleJourney`, `#journey`)**: a sticky full-viewport stage (`min-h-[540dvh]` when scroll pinning is active) that opens directly in deep architectural cobalt-navy twilight blueprint (`#0a182e`–`#193861`) zoomed onto Chapter I (`2008–2012`) with Chapters II–V dormant until scrolled, and dissolves through a brief golden dawn surge into the **original sky-blue → warm-peach palette** (`/bg.webp` on desktop, `/bg-mobile.webp` on mobile, with white chalk strokes and coral-red `UNIQLO` accent) at the Finale. `StarlightJourneyCanvas` runs an unscaled full-viewport WebGL2-native camera fragment shader (zero CSS canvas scaling) over lossless 1× RGB Signed Distance Field textures (`public/journey/doodle-sdf-desktop.webp` / `public/journey/doodle-sdf-mobile.webp`, derived from 4×-supersampled exact EDT: R = tight SDF, G = wide unsigned distance for analytical exponential bloom, B = crisp `UNIQLO` red accent mask) plus the original backdrop textures (with automatic SVG fallback on context loss, unsupported WebGL2, or `prefers-reduced-motion`) alongside a Canvas 2D ambient starlight mote layer. A shared exact projection helper (`computeStageCameraMetrics` / `computeSvgViewBox` / `projectArtworkPointToStage`) keeps the WebGL2 canvas, ref-driven SVG `viewBox`, and fixed-size interactive signpost beacons pixel-locked across desktop zoom and full-width mobile vertical panning (`zoom: 1.0`). Segmented road trails distinguish pixel-traced `"drawn"` glowing roads from delicate masked dashed whitespace `"bridge"` connectors and fade out cleanly with the compass rose on the Finale. Includes an inscribed cinema chapter plate (inline `Cinzel` Roman numeral in the period badge + left-to-right `starlight-inscribe-title` reveal), Director's Cut auto-play pacing (~15s), keyboard navigation (`←`/`→`/`Space`), `IntersectionObserver` offscreen pause, and a `Skip to work` anchor.
   - **Act III — `Things I've Built` (`max-w-6xl`)**: coastal sky-mist to sunlit parchment band (`#ebf2f7` → `#f2ece1` → `#f5efe4`) backed by `CoastalContoursBackground` (WebGL2 per-pixel `fwidth` anti-aliased coastal topographic tidelines with minor/index/shoreline hierarchy, subtle cerulean shallows wash, warm dune tint, single terracotta ridge accent, transform-free `[data-coastal-obstacle]` layout measurement driving rounded-rectangle SDF island-shelf contour deflection plus radiating breaking tide crests and surf foam around the 3 solid showcase cards, tidal ebb-and-flow, scroll parallax, damped mouse-only pointer deflection, `IntersectionObserver` offscreen pause, `prefers-reduced-motion` static frame, and static SVG/CSS fallback), framing a scroll-revealed (`CinematicBandReveal` with `amount: "some"`) asymmetric header, a lifted widescreen Gitropolis feature stage (featuring the captured live 3D Townscaper island image `/gitropolis-preview.webp` with subtle hover zoom and navy-tinted elevation shadow), a responsive 2-column lifted iOS app showcase row (`Catania Board Game` and `Vispark - Summarize Video` with self-hosted squircle icons linking directly to region-neutral App Store pages), an editorial full-width tool ledger with tabular ordinals and category-tinted icon tiles derived from the tool registry, and a `View all <N> tools` CTA.
   - **Act IV — `Connect` (`max-w-6xl`)**: translucent sunlit horizon band with an asymmetric 12-column heading and 6-link responsive social dock where outer hit targets stay stationary on hover and inner rows shift subtly.
4. The page exports homepage-specific metadata via `buildPageMetadata` (`app/_lib/metadata.ts`), complete Open Graph and Twitter Card metadata, `WebSite`, `ProfilePage`, `Person` (named `"Swee Tim Ho"` with `alternateName`, Tokyo `address`, and Apple Developer profile in `sameAs`), and `ItemList` JSON-LD covering the spotlight project, iOS apps, and highlighted tools.
5. `app/layout.tsx` loads `Bricolage_Grotesque` (`--font-bricolage`), `Cinzel` (`--font-cinzel`, `preload: false`), and `Mali` (`--font-mali`) with `display: "swap"` so `--font-display` powers homepage display headlines, `--font-inscription` styles inline Roman numerals on the journey timeline, and `Mali` remains the default site-wide body font.

### Developer tools (`/developer/*`)

1. `app/developer/layout.tsx` wraps all developer routes with a `NavBar` inside an `h-dvh overflow-hidden` column container and renders page content inside a scrollable `<main>` landmark.
2. `app/developer/page.tsx` renders the `ToolDirectory` client component above a visible `ToolGuideSection` (overview, capabilities, FAQs with `FAQPage` JSON-LD, and footer) and builds full-catalog SEO metadata via `buildPageMetadata`.
3. `ToolDirectory` imports `tools` directly, providing client-side search (`/` shortcut on larger screens, `Escape` to clear, `text-base sm:text-sm` to avoid iOS zoom, hidden native WebKit search cancel button so only the custom clear button shows), `min-w-0` category filter pills (`All`, `Data & APIs`, `Media & Web`, `Utilities & AI`) that scroll horizontally in a single row on mobile without overflowing `<main>`, touch-friendly `min-h-10` mobile controls, compact horizontal tool rows on mobile transitioning to the multi-column card grid on `sm+`, category-tinted icon badges, and a `Network` badge for tools that fetch external data.
4. `NavBar` renders a compact active-tool trigger with a slide-down tool switcher menu (`overscroll-contain` and bottom safe-area padding, plus quick links to All Tools and Home, backdrop click, and `Escape` dismissal) on mobile, and a horizontal tool strip on `sm+` that highlights the active tool (`aria-current="page"`), auto-scrolls it into view, shows conditional left/right overflow fades, and only maps vertical wheel scrolling to horizontal scrolling when the strip overflows and is not at an edge.
5. Each tool page (e.g. `json-viewer/page.tsx`) sets keyword-targeted page metadata via `buildPageMetadata` (preserving canonical, Open Graph `type`/`siteName`/`images`, and Twitter Cards), renders `BreadcrumbList` and `WebApplication` JSON-LD, renders its interactive tool workspace, and places a visible below-the-fold `ToolGuideSection` (overview, capability highlights, how-to steps, visible FAQs paired with `FAQPage` JSON-LD, related-tool links, and a consistent footer).
6. The LLM Pricing page renders a persistent `LLM Pricing Comparison` H1 and intro in both loading and loaded states inside `LlmUsage`, fetches live OpenRouter model data client-side with interactive sorting (including a `text-base sm:text-xs` mobile sort select that defaults `"created"` / Newest to descending order and a direction toggle), horizontally scrollable release filters on mobile, responsive model cards on mobile alongside the sortable desktop table, a responsive `CostCalculatorDialog`, and keeps `LlmUsageInfo` plus `ToolGuideSection` visibly rendered below the table in both SSR and hydrated views.
7. The OG Preview page uses a server action (`fetchOgData`) to validate and fetch a user-provided URL server-side, parse its HTML for meta tags, and return structured OG data to the client component for display with a shared responsive `UrlForm`, `min-h-full` non-clipping states, platform cards (with truncated `DiscordPreview` site name and hostname), and stacked Raw Tags rows on mobile.
8. The OpenAPI Viewer page lets users upload an OpenAPI 3.x JSON or YAML file, puts the upload zone above the feature cards on mobile via `LandingHeader`/`LandingFeatures`, uses a slide-over mobile `EndpointSidebar` drawer below `md` with an `"Endpoints"` trigger, parses the spec client-side, and renders an endpoint explorer grouped by tags with wrapping method/path headers, parameter tables, request/response schema views, and improvement suggestions.

### Image Editor flow

1. `/developer/image-editor` renders a Photoshop-style workspace with a persistent tool rail (scrollable horizontally with `no-scrollbar` on mobile), shared canvas area (capped to `max-h-[55dvh]` on mobile so properties controls remain reachable below it), and right properties panel.
2. Users choose Background Remover, Crop, Screenshot Stitcher, Scale, or Export from the tool rail; switching tools keeps each tool mounted and does not clear the current canvas image.
3. `ImageEditor` owns the shared `sourceImages` array, `activeSourceId`, and background-removal results cached by source image ID. Any image uploaded, dropped, or pasted in any tool is added to `sourceImages`, which is shared across all tools. Deleting the active source image resets single-image tools cleanly and cancels any in-flight background-removal worker for that source.
4. The active tool controls the visible canvas overlay and right properties panel: Background Remover shows processing controls with a Source picker, Crop shows crop handles, sizing controls, and a Source picker, and Screenshot Stitcher shows a multi-frame board with layers and stitch settings.
5. Background Remover, Crop, Scale, and Export each display a "Source" card in the properties panel showing all uploaded images as selectable thumbnails. Users can switch the active image without re-uploading.
6. Screenshot Stitcher remains a multi-image composition mode. Users add frames by uploading, dropping, pasting, or selecting shared Source thumbnails.
7. Each tool passes its own currently displayed output blob to `ImageEditor`'s `handleCopyToClipboard` handler so Copy to Clipboard always copies the image visible in the active tool.
8. Background Remover uploads or drops images into `UploadZone`; images are added to `sourceImages` and shown in the Source picker. Users can click "Remove Background AI" per image to start AI processing via `useBackgroundRemoverPool`, which creates one Web Worker per image for concurrent processing (handling `error` and `messageerror` events cleanly). Each worker calls `@imgly/background-removal` and reports progress independently. Users can also choose a static color plus tolerance and click "Remove Selected Color" to run a cancellable client-side worker pass that makes matching pixels transparent, keep AI removal available after static color removal, and reset any processed image back to its original. The Source picker prioritizes processing spinners over cached checkmarks.
9. Crop uploads or imports one shared image, displays a draggable crop rectangle or circle overlay on the canvas (retaining the active shape across editing and cropped phases), moves aspect ratio and anchor controls into the properties panel, then exports the selected region via Canvas API.
10. Screenshot Stitcher uploads multiple images, places each centered inside a consistent frame, applies proportionally scaled spacing and solid/transparent background previews, stacks frames horizontally or vertically, and exports one combined image in the selected format.
11. Export uploads or imports one shared image, converts it to PNG, JPEG, WebP, or aspect-ratio-preserving ICO via Canvas API, shows a quality slider for lossy formats (JPEG, WebP) and size selection for ICO, displays file size in the export preview, and downloads the converted image. Both panel and standalone page modes expose the full controls.

### Image Cropper flow

1. User uploads or drops an image into `UploadZone`.
2. The image is loaded and displayed scaled to fit the container.
3. A centered crop rectangle overlay is rendered with 8 drag handles (corners + edges; 10×10px visible markers inside 36×36px touch hit targets), defaulting to a 1:1 square aspect ratio.
4. User chooses a crop shape (Rectangle or Circle), an aspect ratio (Free, 1:1, 4:3, 3:4, 16:9, 9:16), and an anchor mode (center or edge). Selecting Circle locks the crop to a 1:1 square, hides the aspect-ratio controls, and renders a circular mask/border.
5. In center anchor mode, handles expand/shrink the crop symmetrically from the center. In edge anchor mode, the opposite edge stays fixed.
6. User drags handles to resize or the rectangle body to reposition the crop area.
7. Clicking "Crop" extracts the selected region via Canvas API and produces a PNG blob. In Circle shape the canvas is clipped to a circle, so the output PNG has transparent corners.
8. The result is displayed with download format and reset actions.

### Bitwise Visualizer flow

1. `/developer/bitwise-visualizer` server-renders the `Bitwise Visualizer` H1, subtitle, and interactive client workspace directly (without `ssr: false`), followed by a visible below-the-fold `ToolGuideSection`.
2. The user selects a bit width (8, 16, 32, or 64) and an operator (AND, OR, XOR, NOT, SHL, SHR). Switching width remasks both operands to the new width.
3. Two operands A and B each expose synced Hex/Dec/Bin inputs; editing any one parses it in that base (BigInt) and regenerates the other two. NOT is unary (only A is shown); SHL/SHR treat B as the shift count.
4. Each operand renders as an aligned bit grid grouped into nibbles with the matching hex digit above each group, so hex-to-binary comparison is immediate. Set bits are highlighted; bits where A and B differ get an orange ring for AND/OR/XOR.
5. Bits are toggleable by tapping or clicking cells (enlarged `size-9` touch targets on mobile, `text-base sm:text-sm` inputs with `inputMode` hints); the Result is recomputed live and shown as Hex/Dec/Bin readouts plus its own bit grid.

### JSON Viewer flow

1. The page renders a visible JSON Viewer H1 in the tool header above the workspace, followed by a visible below-the-fold `ToolGuideSection`.
2. User types or pastes JSON into the input textarea (`text-base sm:text-sm` with scroll synced to the whitespace overlay).
3. `useMemo` parses the input; errors are caught and displayed.
4. Valid JSON is rendered as a collapsible tree via recursive `JsonTreeNode` components.
5. On mobile (`< md`), a two-tab switcher (`Input` / `Tree View`) gives each pane full width while `md+` keeps the 50/50 side-by-side split; toolbar actions (Format, Minify, Unescape, Clear, Whitespace toggle) remain labeled and horizontally scrollable with explicit `aria-label` attributes.

### DB Reader flow

1. The empty state renders `LandingHeader` above a responsive container that places the upload button and recently opened database files (persisted in IndexedDB via the File System Access API, with touch-visible remove buttons) before `LandingFeatures` on mobile.
2. User selects or drops a `.db`/`.sqlite`/`.sqlite3` file via file picker or drag-and-drop, or re-opens a recent file from the list.
3. The file is loaded client-side using `sql.js` (WASM-based SQLite) in a Web Worker, parsing the file as an `ArrayBuffer`.
4. All user tables are enumerated from `sqlite_master`; each table's columns are read from SQLite schema metadata, row counts are computed asynchronously, and tables are displayed in a sidebar on `md+` or a slide-over drawer with a mobile header bar (`Tables (N)`, Open, Close) below `md`.
5. Clicking a table closes the mobile drawer if open and shows its rows (paginated at 100 rows per page) in the main data table.
6. A SQL query editor (16px font on mobile to avoid iOS zoom, stacked Run button on narrow viewports) lets users run arbitrary queries against the loaded database; results appear in the same table view.
7. Ctrl+Enter shortcut runs the query, and Ctrl+Space offers table and column autocomplete from the loaded SQLite schema, prioritizing column suggestions in SELECT lists. Query errors are displayed inline.
8. The database can be closed to load a different file.

### Screenshot Stitcher flow

1. User uploads one or more images via drag-and-drop or file picker (multiple files supported).
2. Thumbnails of uploaded screenshots are shown with dimensions; individual images can be removed.
3. User configures a consistent frame width and height, spacing between frames, stack direction, and optional background color from the properties panel.
4. The center canvas shows a live frame preview on a grid background, plus a separate export preview area after generation.
5. Individual screenshots can be removed from the live preview via a hover delete button or from the layers list.
6. Clicking "Stitch Screenshots" uses the Canvas API to fit each image into its frame without cropping or stretching.
7. The generated image stacks all frames horizontally or vertically with the configured spacing and can be downloaded as PNG, JPEG, or WebP.

### OG Preview flow

1. User enters a URL in the input field and submits.
2. The client component calls the `fetchOgData` server action with the URL.
3. The server action accepts only HTTPS URLs, blocks private or reserved hosts, follows redirects only after validating the final host, and limits the fetch to 10 seconds and 512 KB of HTML.
4. The server action parses `<meta>`, `<title>`, and `<link>` tags at the attribute level via `parse-og.ts`, decodes HTML entities in a single pass (including text entities like `&#x27;` and URL query separators like `&amp;`), resolves relative URLs, and returns structured data.
5. The client renders platform-specific preview cards (Facebook, WhatsApp, Discord, LinkedIn) in a grid, plus a raw tags table showing all discovered meta values.

### Black Screen flow

1. `/developer/black-screen` renders an SEO heading and description explaining the tool's purpose.
2. The `BlackScreenButton` client component shows an "Enter Full Black Screen" button (full-width on mobile).
3. Clicking the button activates fullscreen mode via the Fullscreen API, displays a pure black `h-dvh w-dvw` overlay, and briefly shows a fading touch-friendly "Tap anywhere or press Escape to exit" hint.
4. The user exits by pressing Escape or tapping/clicking anywhere; fullscreen is exited (guarded against rejected promises) and the overlay is dismissed.

### OpenAPI Viewer flow

1. `/developer/openapi-viewer` renders server-rendered `LandingHeader` and `LandingFeatures` (alongside `LandingSection`) passed into the `OpenApiViewer` client component.
2. The empty phase uses `min-h-full` and places the upload zone (and recent files with sibling touch-visible delete buttons) above the feature cards on mobile. After loading a file, the landing content is replaced by the viewer.
3. Click-to-browse uses the File System Access API when available, then stores a `FileSystemFileHandle` plus title/version metadata in IndexedDB for recent files; the file input fallback, drag-and-drop, and paste still load specs without storing recent entries.
4. The file is parsed client-side (JSON natively, YAML via js-yaml); endpoints are extracted from `paths` and grouped by tags.
5. A sidebar on `md+` (or a slide-over drawer triggered by the mobile `"Endpoints"` button below `md`) lists all endpoints grouped by tag, showing HTTP method (color-coded), path, summary, and a lock icon when the endpoint requires authorization.
6. Clicking an endpoint displays its details in the main panel: full URL, method badge, summary, description, operation ID, authorization requirements (resolved from per-operation or top-level security against defined security schemes), parameters table (path/query/header), request body schema with content types, and response schemas with status codes.
7. A "Suggestions" toggle analyzes the spec for completeness issues: missing descriptions, missing summaries, missing operation IDs, missing examples, missing error responses, missing server definitions, undefined security scheme references, and unused security scheme definitions. Suggestions are categorized by severity (error, warning, info).
8. Selecting a recent file re-requests read permission and reads the current file contents from the stored handle; the user can load a new file at any time via the "New File" button.

### QR Stream flow

1. `/developer/qr-stream` renders the `QrStream` client component with a labeled, full-width-on-mobile Encode/Decode mode toggle, followed by a visible below-the-fold `ToolGuideSection`.
2. Encoding: the user uploads a file, which is split into ~700-byte chunks. Frame 1 is a JSON header (file name, MIME type, size, total frames) and each following frame is a JSON envelope with a 1-based frame index and base64 chunk, rendered to a QR code on demand via the `qrcode` library inside a responsive square container (clearing inline `width`/`height` styles set by `toCanvas` so the QR never overflows mobile viewports).
3. The stream plays like a video on a canvas with touch-friendly labeled play/pause, prev/next, loop, and a 1–10 fps frame-rate control. The encoder shows file size, frame count, and estimated transfer time, and can record the stream into a downloadable WebM video via `canvas.captureStream` + `MediaRecorder` (hidden when unsupported).
4. Decoding: the user picks a live camera (`getUserMedia`, rear-facing preferred) or a user-provided video file (with a `"Choose another video"` button once loaded) inside a responsive viewport-scaled preview (`max-h-[55dvh]` camera / `max-h-[50dvh]` video on mobile). A `requestAnimationFrame` loop draws each playing video frame to an offscreen canvas and scans it with the `jsqr` library.
5. Decoded frames are collected in a map keyed by frame index (duplicates ignored, out-of-order accepted, and a header naming a different stream resets the collection). The UI shows received/total frames with completion percentage, a progress bar, and missing frame numbers; the sender can loop until the receiver has every frame.
6. When the header plus all data frames are collected, the chunks are decoded from base64, reassembled into a Blob (verified against the header's byte size), and offered as a download with the original file name and type.

### Gitropolis flow

1. `/gitropolis` renders a server-rendered `LandingSection` (H1, feature cards) and a sunlit below-the-fold guide/FAQ/footer section passed into the `Gitropolis` client component (which renders the welcome overlay and demo archipelago immediately on SSR with top-left links back to `/` and `/developer`, then seamlessly transitions to `ready` if a server-side GitHub session exists), plus `BreadcrumbList`, `WebApplication`, and `FAQPage` JSON-LD.
2. On mount, the client component calls the `getGithubData` server action, which reads the `gitropolis_token` httpOnly cookie. With no token it returns `unauthenticated`; otherwise it makes two GitHub GraphQL calls — first `viewer { login name avatarUrl createdAt }` to learn the account's first year, then one query with an aliased `contributionsCollection` (Jan 1 – Dec 31) per year from that first year to the current year — and returns the viewer profile plus one `YearContributions` entry per year. Intensity level is derived server-side as `colors.indexOf(day.color)`. The access token never leaves the server.
3. The `unauthenticated` phase renders the live multi-year demo archipelago (`ContributionTown` with deterministic `createDemoMultiYearContributions`) full-bleed behind a frosted-glass welcome overlay (`landingContent`, optional decoded `?error=` banner, `UsernameLookupForm` accepting plain usernames, `@username`, or `github.com/<username>` URLs and routing directly to `/gitropolis/[username]`, an `"or"` divider, and the `"Sign in with GitHub"` link to `/api/github/login`). Both the welcome and `error` overlays sit over the full-bleed canvas with safe-area padding and internal vertical scrolling on short or landscape viewports.
4. `GET /api/github/login` generates a random `state`, stores it in a short-lived `gitropolis_oauth_state` httpOnly cookie, and redirects to GitHub's authorize URL with the `read:user` scope and a `redirect_uri` derived from the request origin.
5. GitHub redirects back to `GET /api/github/callback?code=...&state=...`, which validates the `state` against the cookie, exchanges the code for an access token at GitHub's token endpoint (using the server-side `GITHUB_CLIENT_SECRET`), stores the token in a `gitropolis_token` httpOnly cookie, and redirects to `/gitropolis`. Failures (state mismatch, exchange error, denied access, missing config) redirect with a descriptive `?error=` code.
6. The `ready` phase defaults to the full-bleed Townscaper-style 3D view (`ContributionTown`), selecting **`"All years"`** (`YearSelection = "all"`) by default when multiple years exist and falling back to the single year otherwise. When `"All years"` is active, a segmented pill bar switches among four one-word combination modes (`AllYearsCombineMode`): **`Archipelago`** (default — separate weekly mini-island per active year), **`Rings`** (single weekly island growing outward chronologically with year-tinted districts), **`Almanac`** (all years folded onto a 365/366-day calendar summing each date across years), and **`Metropolis`** (every day across all years on one dynamically expanded mega-island). A second segmented pill bar switches among three architectural building styles (`TownBuildingStyle`): **`Coastal`** (default Mediterranean & Nordic pastel harbor), **`Kyoto`** (historic Japanese canal town with *yakisugi*/*shikkui* facades, flared *kawara* tile eaves, *chōchin* lanterns, *taikobashi* bridges, and *gojū-no-tō* pagodas), and **`Neo-Harbor`** (zero-wobble cyberpunk harbor with stepped concrete/steel towers, ribbon glazing, vertical neon signboards, helipads, radar geodesics, and signal spires). Switching building styles preserves the current camera angle and replays the spring pop-in wave. `town-grid.ts` generates deterministic irregular relaxed quad meshes with configurable `hexRingCount`, dynamic `computeHexRingCountForCells` sizing (reducing relaxation iterations from 24 to 14 when `hexRingCount > 14`), and coastal lobe phase offsets. `town-grammar.ts` exposes `buildTownModel`, `buildArchipelagoTownModel`, `buildRingsTownModel`, `buildAlmanacTownModel`, `buildMetropolisTownModel`, and `buildTownModelForSelection` using 6-level percentile height scaling (1–10 stories, reserving level 6 for top >97th percentile peaks across single-year and multi-year modes) and style-specific palettes, boat colors, and labels. `town-mesh.ts` cage-deforms watertight clay-wobble or sharp zero-wobble architecture with baked analytical alley/eave vertex AO and seawall weathering into 6 indexed typed-array `BufferGeometry` buckets (with lossless hidden-face culling on flush facade boxes) plus packed per-instance transform/attribute batches for all rigid architectural details (windows, shutters, flower boxes, doors, balconies, lamps, Kyoto shoji/lanterns, and Neo-Harbor ribbon glazing/neon signs/pylons) so full close-up detail renders with zero LOD. Grid generation, model construction, mesh/instance packing, and exact 2D EDT coastline SDF calculation run off the main thread in `town-builder.worker.ts` with zero-copy `Transferable` typed arrays, discarding stale in-flight builds on rapid clicks and caching up to 3 recent modes per dataset in `ContributionTown` (showing a delayed loading pill only if a build exceeds 120ms, with automatic synchronous fallback if `Worker` is unavailable).
7. `TownSceneController` (`town-scene.ts`) renders with vanilla `three` (telephoto `PerspectiveCamera(30)` with far plane `720`, damped `OrbitControls`, procedural stucco/roof-tile/limestone/architectural-panel bump maps, radius-`480` 3-stop sky dome with drifting clouds, concentric radial swell disc mesh over a sculpted 3D radial sandy seabed displaced by shared analytical bathymetry and 384×384/512×512 dual-range exact EDT coastline-SDF (`R` fine near-shore, `G` wide offshore, `B` exact nearest-land reveal order, `A` offshore-smoothed reveal order, half-texel corrected, widened `boundsRadius + 9.5` margin) that gates seabed depth, shoreline contact foam, lapping surf wisps, and caustics progressively in sync with the building pop-in wave, WebGL2 full-resolution depth-buffer underwater refraction pass (`refractionRenderTarget` with `HalfFloatType` color + `DepthTexture` and depth-guarded UV distortion, plus analytical SDF fallback) showing lowered seawalls/pier pilings (`SEAWALL_BOTTOM_Y = -1.15`), deterministic instanced submerged/emerging coastal boulders (with wet base darkening) and gently swaying underwater flora/cobble/coral-pebble clusters, sun-refracted dual-layer Voronoi caustics with subtle shallow RGB dispersion reusing `createWaterDetailTexture`, true Beer-Lambert RGB optical absorption from sunlit sand through luminous turquoise to deep cerulean-cobalt, half-resolution planar reflection pass with Lengyel oblique near-plane clipping, sky-dome fallback, and camera-aligned anisotropic wave distortion, real PCF directional shadows cast onto both seabed and water via `lights: true` + wave-perturbed softened `getWaterShadowMask()` (computed once on the reflection pass and reused by refraction and main passes), 4-octave glassy 2nd-order Stokes swells with `fwidth()` screen-space footprint anti-aliasing, physically-grounded Schlick Fresnel (`F0 = 0.025`, `pow(4.8)`), crisp diamond sun glitter & subtle crest subsurface scattering, organic depth-driven contact froth hugging seawalls/pilings/boats/emerging rocks plus restrained shoreline lapping wisps (no offshore concentric rings), synchronized boat macro-swell bobbing/pitch/roll + moored boat wakes, style-aware water/sky character (`Coastal` crystal turquoise lagoon over warm sunlit sand, `Kyoto` calm clear jade canal over river cobbles + warm lantern reflections, `Neo-Harbor` dark glossy harbor chop over basalt rubble + smeared neon reflections), dynamic sun distance/shadow frustum/fog scaling (`uWaterFogStart = max(55, boundsRadius * 2.4)`) for large archipelagos and Metropolis islands (with camera framing, shadow frustum padding, and circling seagull/drone altitude also scaling with `maxHeight`), instancing-aware GPU squash-and-stretch pop-in + synchronized `customDepthMaterial` shadows + click spring bounce + breeze sway, staggered Twilight glowing windows plus vertex-colored Kyoto lanterns and Neo-Harbor neon emissives, custom luma-protected cool-periwinkle depth contact AO pass with direct-render fallback, circling seagulls/drones scaling with `boundsRadius`, chimney/exhaust smoke distributed across all islands, instanced rotating weathervanes/radar scanners, pop-in water ripples/cloud poofs, 2D spatial-grid prism picking with drag-skip and hover deduplication, and `webglcontextlost`/`webglcontextrestored` handling). Lighting **automatically cycles continuously** through **Morning → Golden Hour → Twilight → Dawn → Morning** (~60s smoothstep loop; paused on Morning under `prefers-reduced-motion`, or lockable via `staticTimeOfDay` for Storybook snapshots), reporting dark/light HUD switches with hysteresis via `onDarkThemeChange`. On desktop (`lg+`), floating frosted-glass HUD pills provide Year selection (`"All years"` + individual years), the building style pill (`Coastal` / `Kyoto` / `Neo-Harbor`), the `"All years"` combine mode pill (`Archipelago` / `Rings` / `Almanac` / `Metropolis`), Town ↔ Heatmap toggle (reusing `ContributionHeatmap`), muted-by-default Web Audio plop sound toggle, Replay Build, PNG snapshot export, Share link copy (with brief `"Copied"` feedback), hover/click inspection tooltip (showing year + week range, combined calendar date + peak year, or exact day), and Sign Out (`POST /api/github/logout`). Below `lg`, `MobileTownControls` replaces the wrapped pill stack with a single-row safe-area-padded top identity bar (plus external CTA slots like `Build yours`), a centered thumb-zone bottom dock (live controls trigger with quick Heatmap and Share actions, or direct utility buttons on minimal views), a translucent expandable bottom controls sheet (scrollable year chips, building style, layout mode, labeled actions, and touch hint), and a dismissible inspection card positioned above the dock.
8. Sharing & OpenGraph: clicking **Share** (in the 3D HUD or Heatmap view) copies a canonical URL built by `buildGitropolisShareUrl` — `/gitropolis/[username]` (default `"All years"` `Archipelago` `Coastal`), appending `?mode=rings|almanac|metropolis`, `?style=kyoto|neo-harbor`, or `?year=YYYY` when non-default (omitting `time` so shared views cycle automatically, while still honoring legacy `?time=` links as the starting phase). The dynamic `/gitropolis/[username]` route loads public contributions via `fetchPublicGithubContributions` (GitHub GraphQL fetching all years when optional `GITHUB_TOKEN` is set, otherwise falling back to GitHub's public `/users/<username>/contributions` HTML calendar cached for 1 hour with `revalidate: 3600`, fetching remaining years in parallel batches of 5 for `"all"`), supports interactive `"All years"`, combine-mode, building-style, and single-year switching without remounting the WebGL canvas, syncs query params with `window.history.replaceState`, and displays a `"Build yours"` CTA linking to `/gitropolis`. Invalid or missing usernames render `app/gitropolis/[username]/not-found.tsx` with a Gitropolis-styled recovery card linking back to `/gitropolis`. Its `generateMetadata` outputs personalized OpenGraph and Twitter Card metadata using the static `public/gitropolis-og.jpg` snapshot (matching `/gitropolis`).

## Key design decisions

- **No API routes**: browser tools run client-side; LLM Pricing fetches OpenRouter data from the client, and OG Preview uses a server action for server-side URL fetching. (Gitropolis is the exception: it adds GitHub OAuth route handlers and a server action because OAuth token exchange requires a server-side client secret.)
- **Web Worker for AI inference**: background removal runs off the main thread to keep the UI responsive.
- **Tool registry pattern**: tools are defined centrally in `app/developer/_lib/tools.ts` and referenced by both the index page and the navbar.
- **ts-pattern for exhaustive matching**: used throughout for state machine transitions and conditional rendering.
- **Private component folders**: components prefixed with `_` (e.g. `_components`, `_lib`, `_hooks`) are colocated with their routes and excluded from routing.
- **Colocated Storybook stories**: UI stories live beside the components they document as `*.stories.tsx` files under `app/`.
- **Server-held OAuth token**: Gitropolis keeps the GitHub access token in an httpOnly, sameSite=lax cookie; only the server action reads it, so the token is never exposed to client JavaScript.

## File map

### Root config

| File | Purpose |
|---|---|
| `README.md` | Project overview and local development instructions |
| `AGENTS.md` | Repository-specific engineering instructions and workflow constraints |
| `.gitignore` | Git ignore rules for dependencies, build outputs, local env files, and generated artifacts |
| `mise.toml` | Pins Bun 1 for local development via mise |
| `bun.lock` | Bun dependency lockfile for the main application |
| `next-env.d.ts` | Next.js generated type declarations |
| `next.config.ts` | Next.js configuration (TypeScript build config with `ignoreBuildErrors` and `tsconfigPath`, image remote patterns, permanent `/developer/llm` → `/developer/llm-usage` redirect, global security headers, WASM content-type header) |
| `tsconfig.json` | TypeScript configuration |
| `tsconfig.build.json` | Production build TypeScript config extending `tsconfig.json`, excluding Storybook stories, `.next/dev/types`, and `.agents` |
| `postcss.config.mjs` | PostCSS with Tailwind |
| `eslint.config.mjs` | ESLint flat config with generated output and vendored `impeccable` skill ignores, plus a scoped `no-img-element` override for `image-editor` blob previews |
| `biome.json` | Biome linter/formatter config |
| `package.json` | Dependencies, Bun package-manager metadata, and scripts |
| `vercel.json` | Vercel project configuration disabling automatic Git deployments for `pr-assets/**` branches |
| `.storybook/main.ts` | Storybook file discovery and framework configuration |
| `.storybook/preview.ts` | Storybook global preview configuration |
| `.storybook/storybook.lock` | Storybook CLI version tracking lockfile |
| `.agents/skills/doc-sync/SKILL.md` | Agent skill for auditing and syncing architecture docs against source code |
| `.agents/skills/impeccable/SKILL.md` | Vendored Impeccable frontend design skill suite (`pbakaus/impeccable` v4.13.22, commit `992e025`) with playbooks, agent configs, and helper scripts |
| `.agents/skills/seo-audit/SKILL.md` | Agent skill for technical, on-page, and content SEO audits |
| `.agents/skills/verify/SKILL.md` | Agent skill for verifying site changes, capturing screenshots/GIFs, and publishing PR assets |
| `.agents/skills/verify/scripts/capture.ts` | Reusable Playwright capture CLI and helper library for screenshots, Storybook snapshots, hardware/software WebGL, and ffmpeg GIF encoding |
| `.agents/skills/verify/scripts/publish-pr-assets.ts` | Helper CLI that publishes PR screenshots/GIFs to an orphan `pr-assets/<branch-name>` branch with root `vercel.json` and prints raw GitHub Markdown links |

Generated or dependency-managed directories such as `.next/`, `node_modules/`, `.git/`, and `tsconfig.tsbuildinfo` are intentionally omitted from the file map.

### `app/` (routes and components)

| File | Purpose |
|---|---|
| `app/layout.tsx` | Root layout (`Mali`, `Bricolage_Grotesque`, and `Cinzel` fonts with `display: "swap"`, `viewportFit: "cover"` viewport config, site icons, global CSS, Google Analytics) |
| `app/manifest.ts` | Web App Manifest (`manifest.webmanifest`) metadata route |
| `app/page.tsx` | Home page - personal profile landing page wrapped in `.profile-stage` with `CinematicBackdrop`, `<main>`, integrated warm-ivory credits `<footer>`, homepage metadata via `buildPageMetadata`, `WebSite`, `ProfilePage`, `Person`, and `ItemList` JSON-LD, Gitropolis spotlight, and selected developer-tool links |
| `app/not-found.tsx` | Custom 404 page with "go home" link |
| `app/robots.ts` | robots.txt generation (allows `/`, disallows `/api/`, references sitemap) |
| `app/sitemap.ts` | XML sitemap listing all static pages, including developer tools |
| `app/_lib/metadata.ts` | Shared `buildPageMetadata` helper and canonical/brand constants guaranteeing consistent canonical, Open Graph, and Twitter Card metadata across routes |
| `app/globals.css` | Tailwind import, theme tokens (`--font-display`, `--font-sans`, dev palette), scrollbar styles (including sunlit `html:has(.profile-stage)` scrollbar), maker profile background styling, scoped `.profile-stage` tokens/selection, sunlit sunlight bloom/horizon veil, pure-CSS masked hero reveal keyframes, and global button bounce (hover scale scoped to `@media (hover: hover)`) |
| `app/privacy/page.tsx` | Privacy policy page |
| `app/terms/page.tsx` | Terms of service page |
| `app/_components/brand-icons.tsx` | Inline SVG brand icon components and hex constants replacing `@icons-pack/react-simple-icons` |
| `app/_components/CinematicBackdrop.tsx` | Client backdrop component with scroll-parallax doodle world, golden-hour sunlight bloom, and subtle top atmospheric sheen respecting `prefers-reduced-motion` |
| `app/_components/CoastalContoursBackground.tsx` | Client WebGL2 animated coastal topographic tidelines background for `#things-ive-built` (isotropic 2D simplex noise, `fwidth` anti-aliased minor/index/shoreline contours, transform-free `[data-coastal-obstacle]` rounded-box SDF island-shelf deflection and breaking surf crests around showcase cards, tidal ebb-and-flow, scroll parallax, damped mouse-only tide deflection, `IntersectionObserver` pause, `prefers-reduced-motion` static frame, and SVG fallback) |
| `app/_components/CoastalContoursBackground.stories.tsx` | Storybook stories for `CoastalContoursBackground` (`Default`, `StaticReducedMotion`, `MobileViewport`) |
| `app/_components/CinematicMotion.tsx` | Client motion primitives (`CinematicMotionProvider`, `HeroDioramaStage`, `CinematicBandReveal`, `ScrollCue`) powered by `motion/react` |
| `app/_components/DoodleJourney.tsx` | Client component rendering the interactive Starlight Blueprint career timeline with dark Chapter I entry, unscaled full-bleed stage, ref-synced SVG `viewBox` and beacons, segmented `"drawn"`/`"bridge"` road trails fading at the Finale, rotating compass rose, Director's Cut auto-play, inscribed chapter plate, and SVG/original-image fallback |
| `app/_components/journeyGeometry.ts` | Pure types, desktop/mobile viewport geometry, pixel-traced segmented road paths, camera keyframes, exact stage projection helpers (`computeStageCameraMetrics`, `computeSvgViewBox`, `projectArtworkPointToStage`, `projectStagePointToArtworkNormalized`), twilight/trail-fade/finale curves, shader state math, and Director's Cut auto-play pacing helpers for `DoodleJourney` |
| `app/_components/StarlightJourneyCanvas.tsx` | Client component running the WebGL2-native camera SDF stroke-ignition and original-palette Finale shader (analytical halos, `dFdx`/`dFdy` anti-aliasing, seamless sky-peach margins) and Canvas 2D ambient starlight motes layer |
| `app/_components/DoodleJourney.stories.tsx` | Storybook stories for `DoodleJourney` (`EntryStage`, `Default`, `RoboticsChapter`, `EnterpriseGenAiChapter`, `MobileViewport`, `FinaleDaylight`) |
| `app/_components/Profile.tsx` | Server Component rendering the open 4-act Sunlit Studio Stage profile page: timx logo masthead and nav, multiplane robot diorama with masked display title, `DoodleJourney` illuminated timeline, Gitropolis 3-plane harbor diorama spotlight, editorial tool ledger, and Connect social dock |
| `app/_components/json-ld.tsx` | JSON-LD structured data components (`WebSiteJsonLd`, `ProfilePageJsonLd`, `PersonJsonLd`, `ItemListJsonLd`, `WebApplicationJsonLd`, `BreadcrumbListJsonLd`, `FrequentlyAskedQuestionsJsonLd`) |
| `app/developer/layout.tsx` | Developer section layout with NavBar, `h-dvh` overflow containment, and scrollable `<main>` landmark |
| `app/developer/page.tsx` | Developer tools index page with `ToolDirectory`, visible `ToolGuideSection` (FAQs + footer), and full-catalog SEO metadata |
| `app/developer/_lib/tools.ts` | Tool registry (name, slug, description, icon, category, runtime) |
| `app/developer/_components/nav-bar.tsx` | Top navigation bar for developer section with a mobile tool-switcher dropdown menu and a desktop (`sm+`) horizontal strip with overflow fades, active auto-scroll, and bounded wheel scrolling |
| `app/developer/_components/tool-directory.tsx` | Client-side searchable and category-filterable developer tools grid with runtime badges |
| `app/developer/_components/tool-guide-section.tsx` | Shared visible below-the-fold guide, capability highlights, how-to steps, FAQs (paired with `FAQPage` JSON-LD), related-tool links, and developer footer |
| `app/developer/_components/tool-guide-section.stories.tsx` | Storybook story for `ToolGuideSection` |
| `app/developer/_components/stepper-input.tsx` | Reusable numeric stepper input used by image editor controls |
| `app/developer/_components/button-click-feedback.stories.tsx` | Storybook showcase of global button click feedback styles |
| `app/developer/_components/number-input.stories.tsx` | Storybook showcase of number input styles |
| `app/developer/bitwise-visualizer/_components/bitwise-visualizer.tsx` | Client re-export wrapper for SSR-enabled `BitwiseVisualizer` |
| `app/developer/bitwise-visualizer/_components/bitwise-visualizer-impl.tsx` | Bitwise Visualizer client component (BigInt bitwise ops, synced hex/dec/bin inputs, nibble-grouped bit grids, clickable bits; persisted width/operator via localStorage) |
| `app/developer/bitwise-visualizer/page.tsx` | Bitwise Visualizer route page |
| `app/developer/json-viewer/_components/json-viewer.tsx` | JSON Viewer client component with crawlable H1 and tool workspace |
| `app/developer/json-viewer/page.tsx` | JSON Viewer route page |
| `app/developer/db-explorer/_components/types.ts` | DB Explorer shared types (TableInfo, QueryResult, DbState, constants, escapeSqlIdentifier) |
| `app/developer/db-explorer/_components/db-worker.ts` | Web Worker that owns sql.js WASM and executes all SQL queries off the main thread |
| `app/developer/db-explorer/_components/use-db-worker.ts` | Hook managing the DB Web Worker lifecycle and typed request/response communication |
| `app/developer/db-explorer/_components/use-file-handle.ts` | Hook for recent files IndexedDB persistence via File System Access API |
| `app/developer/db-explorer/_components/db-explorer.tsx` | DB Explorer orchestrator component (state management, phase rendering) |
| `app/developer/db-explorer/_components/db-explorer-reducer.ts` | DB Explorer reducer (DbExplorerState, DbExplorerAction, ts-pattern dispatch) |
| `app/developer/db-explorer/_components/landing-section.tsx` | Server-rendered landing section with feature cards for SEO |
| `app/developer/db-explorer/_components/empty-state.tsx` | Empty/landing state with file upload and recent files list |
| `app/developer/db-explorer/_components/table-sidebar.tsx` | Sidebar showing loaded tables with row counts |
| `app/developer/db-explorer/_components/query-editor.tsx` | CodeMirror SQL query editor with clause-aware column autocomplete (SELECT list, WHERE, ORDER BY, GROUP BY, HAVING), run button, and Ctrl+Enter shortcut |
| `app/developer/db-explorer/_components/result-view.tsx` | Result display with pagination (wraps ResultTable) |
| `app/developer/db-explorer/_components/cell-dialog.tsx` | Modal for viewing cell values with JSON/JSONL/Markdown highlighting |
| `app/developer/db-explorer/_components/result-table.tsx` | Generic SQL result table rendering (virtualized) |
| `app/developer/db-explorer/_components/pagination.tsx` | Paginated prev/next navigation for query results |
| `app/developer/db-explorer/page.tsx` | DB Explorer route page |
| `app/developer/image-editor/_components/image-editor.tsx` | Combined Image Editor workspace with SSR-rendered H1 header, tool rail, canvas, and properties panel |
| `app/developer/image-editor/_components/editor-info-content.tsx` | Help content shown from the Image Editor info overlay |
| `app/developer/image-editor/page.tsx` | Image Editor route page with metadata, WebApplication JSON-LD, and below-the-fold `ToolGuideSection` |
| `app/developer/image-editor/_components/background-remover/index.tsx` | Background Remover client component with AI and static-color removal actions |
| `app/developer/image-editor/_components/background-remover/types.ts` | Status, phase, and per-image processing types |
| `app/developer/image-editor/_components/background-remover/constants.ts` | Compute step labels, progress ring dimensions, and static color removal defaults |
| `app/developer/image-editor/_components/background-remover/utils.ts` | Progress mapping, formatting utilities, and static color Canvas transform |
| `app/developer/image-editor/_components/background-remover/remove-static-color.ts` | Spawns the static color removal Web Worker and resolves the transparent PNG result |
| `app/developer/image-editor/_components/background-remover/static-color-removal.worker.ts` | Web Worker that applies static color removal on an OffscreenCanvas |
| `app/developer/image-editor/_components/background-remover/checkerboard-pattern.tsx` | SVG checkerboard pattern for transparency |
| `app/developer/image-editor/_components/background-remover/image-comparison-slider.tsx` | Drag-to-compare original vs result |
| `app/developer/image-editor/_components/background-remover/_hooks/use-background-remover-pool.ts` | Pool hook: per-image worker management, concurrent processing |
| `app/developer/image-editor/_components/background-remover/_hooks/background-remover.worker.ts` | Web Worker running @imgly/background-removal |
| `app/developer/image-editor/_components/background-remover/_components/result-view.tsx` | Result display with download/reset |
| `app/developer/image-editor/_components/background-remover/_components/static-color-removal-controls.tsx` | Color picker, tolerance slider, and action controls for static color transparency removal |
| `app/developer/image-editor/_components/background-remover/_components/error-state.tsx` | Error display with retry |
| `app/developer/image-editor/_components/background-remover/_components/compute-progress.tsx` | Step-by-step progress indicator |
| `app/developer/image-editor/_components/background-remover/_components/download-progress.tsx` | Model download progress bar |
| `app/developer/image-editor/_components/upload-zone.tsx` | Shared drag-and-drop upload area with single/multiple image copy |
| `app/developer/image-editor/_components/download-format-selector.tsx` | Shared download format selector (PNG, JPEG, WebP, ICO) and format conversion utility |
| `app/developer/image-editor/_components/canvas-drop-overlay.tsx` | Canvas-level drag overlay with label |
| `app/developer/image-editor/_components/shared/types.ts` | Shared editor tool prop contract used by Background Remover, Crop, Screenshot Stitcher, Scale, and Export |
| `app/developer/image-editor/_components/shared/canvas-zoom-context.ts` | React context sharing the active canvas zoom level with overlays such as crop handles |
| `app/developer/image-editor/_components/shared/tool-panel-layout.tsx` | Shared two-column canvas/sidebar layout with scrollable viewport and pinned zoom/drop overlays |
| `app/developer/image-editor/_components/shared/source-image-panel.tsx` | Shared source image picker panel with add/remove controls and status badges |
| `app/developer/image-editor/_components/shared/sidebar-actions.tsx` | Shared panel actions for primary, format/download, copy, and clear controls |
| `app/developer/image-editor/_components/shared/use-dropped-files.ts` | Shared hook for active-tool canvas drop processing |
| `app/developer/image-editor/_components/shared/use-clipboard-paste.ts` | Shared hook for active-tool image paste handling |
| `app/developer/image-editor/_components/shared/use-source-file-input.ts` | Shared hook for source image file input handling |
| `app/developer/image-editor/_components/shared/use-workspace-reset.ts` | Shared hook for workspace reset key handling |
| `app/developer/image-editor/_components/image-cropper/index.tsx` | Image Cropper client component |
| `app/developer/image-editor/_components/image-cropper/types.ts` | Cropper types (CropRect, DragState, Status, AnchorMode, etc.) |
| `app/developer/image-editor/_components/image-cropper/constants.ts` | Aspect ratio presets, crop shapes, and handle constants |
| `app/developer/image-editor/_components/image-cropper/crop-overlay.tsx` | Draggable crop rectangle with 8 resize handles |
| `app/developer/image-editor/_components/image-cropper/_hooks/use-image-cropper.ts` | Cropper hook for image loading, crop state, drag math, export, and reset logic |
| `app/developer/image-editor/_components/image-cropper/_lib/crop-math.ts` | Crop math utilities (clamp, resize, aspect ratio) |
| `app/developer/image-editor/_components/image-stitch/index.tsx` | Screenshot Stitcher client component (multi-image upload, frame alignment, spacing, selected-format export) |
| `app/developer/image-editor/_components/image-stitch/types.ts` | Stitcher types (ImageItem, StackDirection, StitchedImage, etc.) |
| `app/developer/image-editor/_components/image-stitch/constants.ts` | Checkerboard background style |
| `app/developer/image-editor/_components/image-stitch/_hooks/use-screenshot-stitcher.ts` | Screenshot Stitcher hook for image list state, frame settings, stitching, export, and reset logic |
| `app/developer/image-editor/_components/image-stitch/_lib/stitch-canvas.ts` | Canvas API stitching logic (frame layout, export) |
| `app/developer/image-editor/_components/image-exporter/index.tsx` | Image Exporter client component (format conversion, quality control, favicon ICO export, file size preview) |
| `app/developer/image-editor/_components/image-exporter/encode-ico.ts` | ICO favicon encoder (resizes to 16/32/48px, packs PNG payloads into ICO binary) |
| `app/developer/image-editor/_components/image-scaler/index.tsx` | Image Scaler client component (percentage or dimension resize, Canvas API export) |
| `app/developer/image-editor/_components/image-scaler/_hooks/use-image-scaler.ts` | Scaler hook for image loading, percentage/dimension state, and Canvas API export |
| `app/developer/llm-usage/_components/llm-usage.tsx` | LLM Pricing main client component (filter/search, provider groups) |
| `app/developer/llm-usage/_components/llm-usage-info.tsx` | LLM Pricing SEO heading, intro copy, and educational sections |
| `app/developer/llm-usage/_components/provider-section.tsx` | Expandable provider table with sort headers |
| `app/developer/llm-usage/_components/cost-calculator-dialog.tsx` | Cost calculator modal |
| `app/developer/llm-usage/_components/types.ts` | Shared types (Model, ProviderGroup, SortKey, etc.) |
| `app/developer/llm-usage/_components/constants.ts` | Release filter options |
| `app/developer/llm-usage/_components/helpers.ts` | Formatting utilities (cost, tokens, modalities, relative time) |
| `app/developer/llm-usage/page.tsx` | LLM Pricing route page that renders the client-side OpenRouter fetcher |
| `app/developer/og-preview/_lib/fetch-og.ts` | Server action: fetches URL and returns extracted OG/Twitter meta tags |
| `app/developer/og-preview/_lib/parse-og.ts` | Pure tag-level HTML parser and single-pass HTML entity decoder for OG/Twitter meta tags |
| `app/developer/og-preview/_components/og-preview.tsx` | OG Preview client component |
| `app/developer/og-preview/_components/landing-section.tsx` | Server-rendered landing section with feature cards for SEO |
| `app/developer/og-preview/page.tsx` | OG Preview route page |
| `app/developer/black-screen/page.tsx` | Black Screen route page |
| `app/developer/black-screen/_components/black-screen-button.tsx` | Fullscreen black screen toggle (enter via button, exit via Escape/click) |
| `app/developer/black-screen/_components/landing-section.tsx` | Server-rendered landing section with feature cards for SEO |
| `app/developer/openapi-viewer/page.tsx` | OpenAPI Viewer route page |
| `app/developer/openapi-viewer/_components/landing-section.tsx` | Server-rendered landing section with H1, subtitle, and feature cards for SEO |
| `app/developer/openapi-viewer/_components/openapi-viewer.tsx` | OpenAPI Viewer orchestrator (state management, phase rendering, accepts landing content) |
| `app/developer/openapi-viewer/_components/types.ts` | OpenAPI Viewer shared types (OpenApiSpec, OpenApiOperation, ViewerState, Suggestion, etc.) |
| `app/developer/openapi-viewer/_components/upload-zone.tsx` | Empty-state upload UI with drag-and-drop and recent files list |
| `app/developer/openapi-viewer/_components/endpoint-sidebar.tsx` | Sidebar with spec info (title, version, servers), grouped/tagged endpoint list, and authorization indicators |
| `app/developer/openapi-viewer/_components/endpoint-detail.tsx` | Main panel showing selected endpoint details (including authorization) or suggestions |
| `app/developer/openapi-viewer/_components/param-table.tsx` | Parameter table component (path/query/header params) |
| `app/developer/openapi-viewer/_components/body-section.tsx` | Request body section with content types and schema previews |
| `app/developer/openapi-viewer/_components/responses-section.tsx` | Responses section with status codes and schema previews |
| `app/developer/openapi-viewer/_components/security-section.tsx` | Endpoint authorization details resolved from security schemes |
| `app/developer/openapi-viewer/_components/suggestion-item.tsx` | Single suggestion item with severity icon |
| `app/developer/openapi-viewer/_lib/constants.ts` | HTTP method color and background mappings |
| `app/developer/openapi-viewer/_lib/parse-spec.ts` | OpenAPI spec parsing and endpoint extraction |
| `app/developer/openapi-viewer/_lib/suggestions.ts` | Spec completeness suggestion generation |
| `app/developer/openapi-viewer/_lib/schema-resolver.tsx` | $ref resolution, example generation, highlighted JSON preview, and example/schema tab switcher |
| `app/developer/openapi-viewer/_lib/recent-files.ts` | Recent file labeling helpers |
| `app/developer/openapi-viewer/_lib/use-file-handle.ts` | IndexedDB persistence for OpenAPI Viewer file handles and recent-file metadata |
| `app/developer/markdown-formatter/page.tsx` | Markdown Formatter route page |
| `app/developer/markdown-formatter/_components/markdown-formatter.tsx` | Markdown Formatter client component (input/output panes with mobile `Input`/`Formatted`/`Preview` tab switcher, scrollable labeled toolbar, format/copy/download actions, wrapping live stats) |
| `app/developer/markdown-formatter/_components/markdown-preview.tsx` | GFM-aware markdown preview renderer (react-markdown + remark-gfm) |
| `app/developer/markdown-formatter/_lib/format-markdown.ts` | remark + remark-gfm formatter that normalizes and aligns markdown |
| `app/developer/markdown-formatter/_lib/sample-markdown.ts` | Sample markdown document loaded into the formatter on first render |
| `app/developer/qr-stream/page.tsx` | QR Stream route page |
| `app/developer/qr-stream/_components/qr-stream.tsx` | QR Stream client shell with Encode/Decode mode toggle |
| `app/developer/qr-stream/_components/encoder.tsx` | QR Stream encoder (file upload, chunked QR frames, playback controls, WebM export via MediaRecorder) |
| `app/developer/qr-stream/_components/decoder.tsx` | QR Stream decoder (live camera and video-file scanning via jsqr, frame collection, progress, file reassembly and download) |
| `app/developer/qr-stream/_lib/qr-protocol.ts` | QR Stream frame protocol (chunking, JSON envelopes, base64 helpers, frame parsing, file assembly) |
| `app/gitropolis/page.tsx` | Gitropolis route page (metadata via `buildPageMetadata`, Breadcrumb/WebApplication/FAQ JSON-LD, visible below-the-fold guide & footer, client orchestrator) |
| `app/gitropolis/[username]/page.tsx` | Dynamic public share page for a GitHub user's Gitropolis town with personalized `generateMetadata`, clean base canonical URL (with `noindex` on non-default query variants), Breadcrumb & WebApplication JSON-LD, 404 handling, and transient error recovery |
| `app/gitropolis/[username]/not-found.tsx` | Gitropolis-styled not-found recovery page for invalid or unknown GitHub usernames linking back to `/gitropolis` |
| `app/gitropolis/[username]/_components/shared-gitropolis.tsx` | Public share client orchestrator (cached/on-demand `"All years"` and single-year switching, URL param sync, Town ↔ Heatmap toggle with stacked all-years view, Share link copy, `"Build yours"` CTA) |
| `app/gitropolis/_components/gitropolis.tsx` | Gitropolis client orchestrator (auth phase machine, full-bleed multi-year demo archipelago backdrop with mobile-safe welcome and error overlays including `UsernameLookupForm` above the GitHub OAuth sign-in link, `"All years"` default year switcher, Share button in Heatmap, Town ↔ Heatmap view toggle, sign-out) |
| `app/gitropolis/_components/username-lookup-form.tsx` | Client form component for entering a public GitHub username, `@username`, or `github.com/<username>` URL with inline validation and transition loading state routing to `/gitropolis/[username]` |
| `app/gitropolis/_components/contribution-town.tsx` | Full-bleed 3D town & archipelago client component backed by `town-builder.worker.ts` (3-entry per-dataset LRU cache, stale request cancellation, delayed loading indicator, synchronous fallback) and auto-adapting frosted-glass HUD (desktop `lg+` inline pills, mobile `< lg` single-row identity bar + `MobileTownControls`, dismissible inspection card, safe-area insets, WebGL fallback) |
| `app/gitropolis/_components/mobile-town-controls.tsx` | Mobile (`< lg`) thumb-zone bottom dock and translucent expandable controls sheet (shared `BUILDING_STYLE_OPTIONS` and `COMBINE_MODE_OPTIONS`, scrollable year chips, building style, layout mode, labeled actions, touch hint, minimal dock mode, Escape/click-away close, reduced-motion support) |
| `app/gitropolis/_components/town-scene.ts` | Vanilla Three.js scene controller (`setPackedTownData` + `setTownModel` wrapper, automatic 4-stop Morning → Golden Hour → Twilight → Dawn lighting cycle with `staticTimeOfDay` override, sky dome, sculpted 3D radial sandy seabed + WebGL2 depth-buffer underwater refraction pass with depth-guarded distortion and analytical SDF fallback, deterministic instanced submerged/emerging coastal boulders and swaying underwater flora/cobble/coral-pebble clusters, sun-refracted dual-layer Voronoi caustics with shallow RGB dispersion reusing `createWaterDetailTexture`, true Beer-Lambert RGB absorption, half-res oblique-clipped planar reflection pass with anisotropic wave distortion, wave-perturbed softened PCF directional shadows reused across refraction and main passes, 4-octave glassy 2nd-order Stokes swells with `fwidth()` footprint AA, physically-grounded Schlick Fresnel, depth-driven organic contact froth & restrained shoreline lapping wisps, synchronized boat macro-swell & wake uniforms, style-aware water/sky/material switching, dynamic shadow/fog/SDF scaling, instancing-aware GPU pop-in/bounce/sway shaders + depth pass, Twilight windows + Kyoto lantern & Neo-Harbor neon emissives, luma-protected depth contact AO pass, seagulls/drones, smoke, boats/punts/skiffs, instanced weathervanes/radar scanners, ripples/poofs, 2D spatial-grid prism picking with drag-skip and hover deduplication, `webglcontextlost`/`webglcontextrestored` handling) |
| `app/gitropolis/_components/contribution-heatmap.tsx` | GitHub-style contribution calendar heatmap (months, weekday gutter, intensity levels, legend) |
| `app/gitropolis/_components/landing-section.tsx` | Server-rendered landing section with feature cards over the frosted-glass demo archipelago card |
| `app/gitropolis/_components/types.ts` | Gitropolis shared types (ContributionDay/Week, GithubUser, YearContributions, YearSelection, AllYearsCombineMode, GithubData) |
| `app/gitropolis/_lib/share.ts` | Pure share URL helpers, `normalizeGithubUsernameInput`, and strict validators for GitHub usernames, year selections (`"all"` or numeric year), all-years combine modes (`?mode=`), building styles (`?style=`), and lighting presets |
| `app/gitropolis/_lib/public-github.ts` | Server-side public GitHub contributions fetcher (optional `GITHUB_TOKEN` GraphQL primary + batched public `/users/<username>/contributions` HTML fallback for `"all"` or single years, wrapped with React `cache`) |
| `app/gitropolis/_lib/public-github-actions.ts` | Server action exposing `fetchPublicGithubYearAction` for client-side `"All years"` and year switching on shared towns |
| `app/gitropolis/_lib/town-types.ts` | Procedural town shared types (Point2D, QuadCell, TownGrid, TimeOfDayPreset, TownBuildingStyle, RoofStyle, CellKind, CourtyardFeature, TownCellPeriod, ArchipelagoIsland, TownPaletteColor, TownCell, CanalBridge, AlleyClothesline, MooredBoat, ChimneyOutlet, WeathervaneAnchor, TownModel) |
| `app/gitropolis/_lib/town-grid.ts` | Deterministic irregular relaxed quad mesh generator with configurable `hexRingCount`, dynamic `computeHexRingCountForCells` sizing, and coastal lobe phase offsets |
| `app/gitropolis/_lib/town-grammar.ts` | Neighbor-aware architectural grammar (`buildTownModel`, `buildArchipelagoTownModel`, `buildRingsTownModel`, `buildAlmanacTownModel`, `buildMetropolisTownModel`, `buildTownModelForSelection`) supporting single-year islands, all four all-years combination modes, and all three building styles (`coastal`, `kyoto`, `neo-harbor`) |
| `app/gitropolis/_lib/town-packed-types.ts` | Pure worker-safe transferable types (`MaterialBucketName`, `InstancePrototypeIdentifier`, `INSTANCE_PROTOTYPE_SPECIFICATIONS`, `PackedBucketData`, `PackedInstanceBatch`, `ExactOutletAnchor`, `PackedCoastlineSignedDistanceField`, `PackedTownBuildResult`) |
| `app/gitropolis/_lib/town-textures.ts` | Procedural canvas bump maps (stucco, roof tile, limestone, architectural panel), seamless toroidal mipmapped `createWaterDetailTexture` (4-channel cellular foam lace, Voronoi caustics, micro-bubble speckles, and sunlit seabed ripples/pebbles), pure-math `computeCoastlineSignedDistanceFieldData` dual-range 2D EDT generator with widened `boundsRadius + 9.5` coastal margin (`R` fine near-shore, `G` wide offshore, `B` exact nearest-land reveal order, `A` offshore-smoothed reveal order, half-texel corrected), and Three.js `DataTexture` wrapper (`createCoastlineSignedDistanceFieldTexture`, `buildCoastlineSignedDistanceField`) |
| `app/gitropolis/_lib/town-mesh.ts` | Indexed growable typed-array quad-cage mesh packer and GPU `InstancedMesh` prototype registry for Coastal, Kyoto, and Neo-Harbor styles (deepened `SEAWALL_BOTTOM_Y = -1.15` submerged foundations and pier pilings, 6 custom buckets with lossless hidden-face culling on flush facade boxes, 24 rigid architectural detail prototypes, `buildPackedTownMeshes`, `buildPackedTownData`, `unpackBucketGeometry`, and style-specific boat geometry builder) |
| `app/gitropolis/_lib/town-builder.worker.ts` | Web Worker executing `buildPackedTownData` (grid, grammar, mesh/instance packing, coastline SDF) off the main thread and transferring typed array buffers zero-copy |
| `app/gitropolis/_lib/town-audio.ts` | Muted-by-default Web Audio pentatonic marimba/woodblock plop synthesizer |
| `app/gitropolis/_lib/demo-contributions.ts` | Deterministic single-year (`balanced`, `active`, `sparse`) and multi-year (`createDemoMultiYearContributions`) contribution generators for Demo Island and Storybook stories |
| `app/gitropolis/_lib/github.ts` | Server action reading the token cookie and fetching every contribution year via GitHub GraphQL |
| `app/api/github/login/route.ts` | GitHub OAuth authorize redirect (generates and stores CSRF state, redirects to GitHub) |
| `app/api/github/callback/route.ts` | GitHub OAuth callback (validates state, exchanges code for token, sets token cookie, redirects) |
| `app/api/github/logout/route.ts` | Clears the Gitropolis token cookie |

Storybook stories are colocated with their UI components: `app/_components/Profile.stories.tsx`, `app/developer/_components/nav-bar.stories.tsx`, `app/developer/_components/tool-directory.stories.tsx`, `app/developer/_components/number-input.stories.tsx`, `app/developer/_components/button-click-feedback.stories.tsx`, `app/developer/bitwise-visualizer/_components/bitwise-visualizer-impl.stories.tsx`, `app/developer/json-viewer/_components/json-viewer.stories.tsx`, `app/developer/markdown-formatter/_components/markdown-formatter.stories.tsx`, `app/developer/db-explorer/_components/table-sidebar.stories.tsx`, `app/developer/openapi-viewer/_components/endpoint-sidebar.stories.tsx`, `app/developer/openapi-viewer/_components/security-section.stories.tsx`, `app/developer/image-editor/_components/image-editor.stories.tsx`, `app/developer/image-editor/_components/background-remover/index.stories.tsx`, `app/developer/image-editor/_components/background-remover/_components/compute-progress.stories.ts`, `app/developer/image-editor/_components/background-remover/_components/download-progress.stories.ts`, `app/developer/image-editor/_components/background-remover/_components/error-state.stories.ts`, `app/developer/image-editor/_components/background-remover/_components/result-view.stories.tsx`, `app/developer/image-editor/_components/background-remover/_components/static-color-removal-controls.stories.tsx`, `app/developer/image-editor/_components/background-remover/_components/upload-zone.stories.ts`, `app/developer/image-editor/_components/background-remover/checkerboard-pattern.stories.tsx`, `app/developer/image-editor/_components/background-remover/image-comparison-slider.stories.tsx`, `app/developer/image-editor/_components/image-cropper/index.stories.tsx`, `app/developer/image-editor/_components/image-stitch/index.stories.tsx`, `app/developer/image-editor/_components/image-scaler/index.stories.tsx`, `app/developer/image-editor/_components/image-exporter/index.stories.tsx`, `app/developer/llm-usage/_components/provider-section.stories.tsx`, `app/developer/llm-usage/_components/cost-calculator-dialog.stories.tsx`, `app/developer/og-preview/_components/og-preview.stories.tsx`, `app/developer/black-screen/_components/black-screen-button.stories.tsx`, `app/gitropolis/_components/contribution-heatmap.stories.tsx`, `app/gitropolis/_components/contribution-town.stories.tsx`, `app/gitropolis/_components/landing-section.stories.tsx`, `app/gitropolis/_components/username-lookup-form.stories.tsx`, and `app/developer/qr-stream/_components/qr-stream.stories.tsx`.

### `app/` assets

| File | Purpose |
|---|---|
| `app/favicon.ico` | Site favicon (Next.js App Router convention) |
| `app/opengraph.jpg` | Open Graph image for social media previews |

### `public/` (static assets)

| File | Purpose |
|---|---|
| `public/linkedin.svg` | LinkedIn icon |
| `public/bg.webp` | Original doodle background image for the home page |
| `public/journey/doodle-ink-desktop.webp` | Extracted transparent studio-ink line-art matte (with terracotta `UNIQLO` badge) for desktop `DoodleJourney` SVG fallback and SDF source |
| `public/journey/doodle-ink-mobile.webp` | Extracted transparent studio-ink line-art matte (with terracotta `UNIQLO` badge) for mobile `DoodleJourney` SVG fallback and SDF source |
| `public/journey/doodle-sdf-desktop.webp` | Lossless 1× (`1672×941`) RGB Signed Distance Field texture derived from 4×-supersampled exact EDT (R = tight SDF, G = wide bloom distance, B = `UNIQLO` red accent mask) for desktop `StarlightJourneyCanvas` |
| `public/journey/doodle-sdf-mobile.webp` | Lossless 1× (`941×1672`) RGB Signed Distance Field texture derived from 4×-supersampled exact EDT (R = tight SDF, G = wide bloom distance, B = `UNIQLO` red accent mask) for mobile `StarlightJourneyCanvas` |
| `public/journey/chapter-foundations.webp` | 3D miniature vignette for the `2008–2012` Foundations & Robot Soccer card |
| `public/journey/chapter-embedded.webp` | 3D miniature vignette for the `2012–2016` Embedded Systems & Early Mobility card |
| `public/journey/chapter-genai.webp` | 3D miniature vignette for the `May 2025–Present` Enterprise GenAI & Global Scale card |
| `public/profile-image.webp` | Profile avatar image |
| `public/timx-logo.png` | Site logo |
| `public/sql-wasm.wasm` | sql.js WASM binary for client-side SQLite in DB Explorer |
| `public/bitwise-visualizer-og.jpg` | Open Graph image for Bitwise Visualizer tool |
| `public/image-editor-og.jpg` | Open Graph image for Image Editor tool |
| `public/json-viewer-og.jpg` | Open Graph image for JSON Viewer tool |
| `public/llm-pricing-og.jpg` | Open Graph image for LLM Pricing tool |
| `public/db-explorer-og.jpg` | Open Graph image for DB Explorer tool |
| `public/og-preview-og.jpg` | Open Graph image for OG Preview tool |
| `public/black-screen-og.jpg` | Open Graph image for Black Screen tool |
| `public/openapi-viewer-og.jpg` | Open Graph image for OpenAPI Viewer tool |
| `public/markdown-formatter-og.jpg` | Open Graph image for Markdown Formatter tool |
| `public/qr-stream-og.jpg` | Open Graph image for QR Stream tool |
| `public/apps/catania-icon.webp` | Self-hosted 256×256 App Store icon for Catania Board Game on the homepage |
| `public/apps/vispark-icon.webp` | Self-hosted 256×256 App Store icon for Vispark - Summarize Video on the homepage |
| `public/gitropolis-og.jpg` | Static 1200×630 Open Graph snapshot of the 3D Gitropolis coastal town |
| `public/gitropolis-preview.webp` | Captured 3D Gitropolis coastal town preview image for the homepage spotlight card |

## Dependencies

### Runtime dependencies

| Package | Version | Purpose |
|---|---|---|
| `@codemirror/autocomplete` | ^6.20.4 | CodeMirror autocomplete for DB Explorer query editor |
| `@codemirror/commands` | ^6.11.2 | CodeMirror editing commands |
| `@codemirror/lang-sql` | ^6.10.0 | CodeMirror SQL language support |
| `@codemirror/state` | ^6.7.6 | CodeMirror editor state |
| `@codemirror/view` | ^6.44.5 | CodeMirror editor view |
| `@imgly/background-removal` | ^1.7.0 | Client-side AI background removal |
| `@next/third-parties` | ^16.5.3 | Google Analytics integration |
| `@tanstack/react-virtual` | ^3.15.7 | Virtual scrolling for DB Explorer result table |
| `clsx` | ^2.1.1 | Conditional CSS class joining |
| `date-fns` | ^4.4.0 | Date formatting utilities |
| `lucide-react` | ^1.98.0 | Icon library |
| `motion` | ^15.1.0 | Animation library for scroll-driven and interactive motion on the homepage |
| `next` | 16.5.3 | React framework |
| `react` | 19.3.1 | UI library |
| `react-dom` | 19.3.1 | React DOM renderer |
| `react-markdown` | ^10.1.0 | Markdown rendering |
| `remark` | ^15.0.1 | Markdown processor used by Markdown Formatter |
| `remark-gfm` | ^4.0.1 | GitHub Flavored Markdown plugin for react-markdown |
| `js-yaml` | ^5.6.2 | YAML parser for OpenAPI Viewer |
| `jsqr` | ^1.4.0 | QR code scanning for the QR Stream decoder |
| `qrcode` | ^1.5.4 | QR code generation for the QR Stream encoder |
| `sql.js` | ^1.17.0 | Client-side WASM SQLite for DB Explorer tool |
| `three` | ^0.188.0 | WebGL engine for the Gitropolis isometric contribution city |
| `ts-pattern` | ^5.9.2 | Pattern matching with exhaustive checks |

### Dev dependencies

| Package | Version | Purpose |
|---|---|---|
| `@biomejs/biome` | 2.6.12 | Linter/formatter |
| `@storybook/nextjs-vite` | ^11.1.2 | Storybook integration for Next.js |
| `@tailwindcss/postcss` | ^4.3.5 | Tailwind CSS PostCSS plugin |
| `@types/qrcode` | ^1.5.6 | qrcode type definitions |
| `@types/node` | ^26.6.12 | Node.js type definitions |
| `@types/react` | ^19.3.4 | React type definitions |
| `@types/react-dom` | ^19.3.0 | React DOM type definitions |
| `@types/sql.js` | ^1.16.1 | sql.js type definitions |
| `@types/three` | ^0.188.0 | Three.js type definitions |
| `@typescript/native-preview` | ^7.0.0-dev.20260707.2 | Native Go TypeScript compiler (`tsgo`) used for `typecheck` and `build` scripts |
| `eslint` | ^9.39.5 | JavaScript linter |
| `eslint-config-next` | 16.5.3 | Next.js ESLint config |
| `eslint-plugin-storybook` | ^11.1.2 | Storybook ESLint plugin |
| `storybook` | ^11.1.2 | Component development environment |
| `tailwindcss` | ^4.3.5 | Utility-first CSS framework |
| `typescript` | ^6.0.3 | TypeScript compiler |
| `vite` | ^8.4.6 | Build tool (used by Storybook) |

## Environment variables

This application uses the following environment variables:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Google Analytics measurement ID (e.g. `G-XXXXXXXXXX`). Optional; if unset, the GA script is not loaded. |
| `GITHUB_CLIENT_ID` | GitHub OAuth app client ID. Required for Gitropolis sign-in. The matching `redirect_uri` (`<origin>/api/github/callback`, e.g. `http://localhost:3000/api/github/callback` in dev and `https://timx.co/api/github/callback` in prod) must be registered on the GitHub OAuth app. |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth app client secret. Required for Gitropolis sign-in. Server-side only; never exposed to the client. |
| `GITHUB_TOKEN` | Optional server-side GitHub token enabling GraphQL queries for shared `/gitropolis/[username]` pages. When unset, Gitropolis falls back to GitHub's public contributions calendar HTML. |

## Types

### `Tool` (app/developer/_lib/tools.ts)

```typescript
type ToolCategory =
  | "data-and-apis"
  | "media-and-web"
  | "utilities-and-ai"

type ToolRuntime = "local" | "network"

type Tool = {
  name: string
  slug: string
  description: string
  icon: LucideIcon
  category: ToolCategory
  runtime: ToolRuntime
}
```

### `ProfileProps` (app/_components/Profile.tsx)

```typescript
type ProfileSocialLink = {
  icon?: ComponentType<{
    size?: number
    color?: string
    "aria-hidden"?: boolean
  }>
  color?: string
  imageUrl?: string
  linkUrl: string
  label: string
}

type ProfileCraftArea =
  | "Embedded"
  | "Cloud"
  | "Mobile"
  | "AI"
  | "Robotics"
  | "Blockchain"

type ProfileFeaturedWorkCategory = ToolCategory | "project"

type ProfileFeaturedLink = {
  title: string
  description: string
  href: string
  icon?: LucideIcon
  category: ProfileFeaturedWorkCategory
  badge?: string
  imageUrl?: string
  imageAlt?: string
}

type ProfileApplicationLink = {
  title: string
  description: string
  href: string
  badge: string
  iconUrl: string
  iconAlt: string
}

type ProfileProps = {
  title: string
  description: string
  imageUrl: string
  socialLinks: ProfileSocialLink[]
  craftAreas: ProfileCraftArea[]
  featuredApplications?: ProfileApplicationLink[]
  featuredToolLinks: ProfileFeaturedLink[]
  journeyChapters: DoodleJourneyChapter[]
  spotlightWork?: ProfileFeaturedLink
  totalToolCount: number
}
```

### `CoastalContoursBackgroundProps` (app/_components/CoastalContoursBackground.tsx)

```typescript
type CoastalContoursBackgroundProps = {
  className?: string
  staticTimeSeconds?: number
}
```

### `DoodleJourneyProps` (app/_components/DoodleJourney.tsx)

```typescript
type DoodleJourneyChapterIdentifier =
  | "foundations"
  | "embedded-mobility"
  | "robotics-scale"
  | "indie-experiments"
  | "enterprise-genai"

type DoodleJourneyImageFit = "cover" | "contain"

type DoodleJourneyActionLink = {
  label: string
  href: string
}

type DoodleJourneyChapter = {
  identifier: DoodleJourneyChapterIdentifier
  periodLabel: string
  title: string
  summary: string
  highlights: string[]
  imageUrl: string
  imageAlt: string
  imageFit?: DoodleJourneyImageFit
  actionLink?: DoodleJourneyActionLink
}

type DoodleJourneyProps = {
  chapters: DoodleJourneyChapter[]
  skipTargetIdentifier?: string
  initialActiveChapterIndex?: number
  disableScrollPinning?: boolean
}
```

### JSON-LD types (app/_components/json-ld.tsx)

```typescript
type PostalAddressData = {
  addressLocality: string
  addressCountry: string
}

type PersonJsonLdProps = {
  name: string
  alternateName?: readonly string[]
  url: string
  jobTitle: string
  description: string
  image?: string
  address?: PostalAddressData
  knowsAbout?: readonly string[]
  sameAs: readonly string[]
}

type WebSiteJsonLdProps = {
  name: string
  alternateName?: readonly string[]
  url: string
  description: string
}

type ProfilePageJsonLdProps = {
  name: string
  description: string
  url: string
}

type WebApplicationJsonLdProps = {
  name: string
  description: string
  url: string
  applicationCategory: string
  featureList?: readonly string[]
  screenshot?: string
}

type FrequentlyAskedQuestion = {
  question: string
  answer: string
}

type FrequentlyAskedQuestionsJsonLdProps = {
  items: readonly FrequentlyAskedQuestion[]
}

type ItemListJsonLdProps = {
  name: string
  description: string
  items: readonly { name: string; url: string; description: string }[]
}

type BreadcrumbItem = {
  name: string
  url: string
}

type BreadcrumbListJsonLdProps = {
  items: readonly BreadcrumbItem[]
}
```

### DB Explorer types (app/developer/db-explorer/_components/types.ts)

```typescript
type TableInfo = {
  name: string
  columns: string[]
  rowCount: number
}

type QueryResult = {
  columns: string[]
  rows: SqlValue[][]
}

type RecentFile = {
  name: string
  size: number
  lastOpened: number
}

type DbState =
  | { phase: "empty" }
  | { phase: "loading" }
  | { phase: "ready"; tables: TableInfo[] }
  | { phase: "error"; message: string }
```

### Background Remover types (app/developer/image-editor/_components/background-remover/types.ts)

```typescript
type ComputePhase =
  | "decoding"
  | "computing-inference"
  | "computing-mask"
  | "encoding"

type ProcessingStatus = { phase: "downloading-model" } | { phase: ComputePhase }

type Status =
  | { phase: "idle" }
  | { phase: "ready"; originalUrl: string }
  | { phase: "processing"; status: ProcessingStatus; progress: number; originalUrl: string }
  | { phase: "done"; originalUrl: string; resultUrl: string }
  | { phase: "error"; message: string }

type PerImageStatus =
  | { phase: "processing"; status: ProcessingStatus; progress: number }
  | { phase: "done"; resultUrl: string }
  | { phase: "error"; message: string }
```

### Shared editor tool props (app/developer/image-editor/_components/shared/types.ts)

```typescript
type EditorToolProps = {
  variant?: "page" | "panel"
  isActive?: boolean
  activeSourceId?: string | null
  onActiveSourceChange?: (id: string | null) => void
  workspaceResetKey?: number
  onClearWorkspace?: () => void
  onCopyToClipboard?: (blob: Blob) => void | Promise<void>
  droppedFiles?: File[]
  droppedFilesKey?: number
  canvasDropProps?: CanvasDropProps
  sourceImages?: SourceImage[]
  onRemoveSourceImage?: (id: string) => void
  onAddSourceImages?: (files: File[]) => Promise<SourceImage[]>
  backgroundRemovalResults?: Record<string, BackgroundRemovalResult>
  onBackgroundRemovalResult?: (sourceId: string, blob: Blob) => void
  onClearBackgroundRemovalResult?: (sourceId: string) => void
}
```

`BackgroundRemover`, `ImageCropper`, `ScreenshotStitcher`, `ImageScaler`, and `ImageExporter` all consume this shared prop contract.

### Worker types (app/developer/image-editor/_components/background-remover/_hooks/background-remover.worker.ts)

```typescript
type WorkerRequest = { type: "process"; file: File }

type WorkerEvent =
  | { type: "progress"; key: string; current: number; total: number }
  | { type: "done"; blob: Blob }
  | { type: "error"; message: string }
```

### Image Editor shared types (app/developer/image-editor/_components/image-editor.tsx)

```typescript
type EditorTool = "background" | "crop" | "stitch" | "scale" | "export"

type SourceImage = {
  id: string
  blob: Blob
  url: string
  name: string
  naturalWidth: number
  naturalHeight: number
}

type BackgroundRemovalResult = {
  blob: Blob
  url: string
}

type ToolItem = {
  id: EditorTool
  name: string
  shortName: string
  description: string
  icon: LucideIcon
}

type CanvasDropProps = {
  isDragOver: boolean
  overlayLabel: string
  onDragOver: (e: React.DragEvent) => void
  onDragEnter: (e: React.DragEvent) => void
  onDragLeave: (e: React.DragEvent) => void
  onDrop: (e: React.DragEvent) => void
}

type ImageEditorProps = {
  infoContent: React.ReactNode
}
```

### Upload Zone types (app/developer/image-editor/_components/upload-zone.tsx)

```typescript
type UploadZoneProps = {
  isDragOver: boolean
  multiple?: boolean
  onClick: () => void
  onDrop: (event: React.DragEvent) => void
  onDragOver: (event: React.DragEvent) => void
  onDragLeave: (event: React.DragEvent) => void
}
```

### Download format types (app/developer/image-editor/_components/download-format-selector.tsx)

```typescript
type DownloadFormat = "png" | "jpeg" | "webp" | "ico"
```

### Image Cropper types (app/developer/image-editor/_components/image-cropper/types.ts)

```typescript
type CropRect = {
  x: number
  y: number
  width: number
  height: number
}

type AnchorMode = "center" | "edge"

type CropShape = "rectangle" | "circle"

type AspectRatioPreset = "free" | "1:1" | "4:3" | "3:4" | "16:9" | "9:16" | "21:9" | "2:1" | "custom"

type AspectRatioOption = {
  label: string
  preset: AspectRatioPreset
  ratio: number | null
}

type DragState = {
  type: "move" | "nw" | "ne" | "sw" | "se" | "n" | "s" | "e" | "w"
  startX: number
  startY: number
  startCrop: CropRect
  canvasZoom: number
}

type Status =
  | { phase: "idle" }
  | { phase: "editing"; imageUrl: string; imageWidth: number; imageHeight: number }
  | { phase: "cropped"; originalUrl: string; croppedUrl: string; croppedBlob: Blob }

type ImageCropperProps = EditorToolProps
```

### Image Scaler types (app/developer/image-editor/_components/image-scaler/_hooks/use-image-scaler.ts)

```typescript
type Status =
  | { phase: "idle" }
  | { phase: "editing"; imageUrl: string; imageWidth: number; imageHeight: number }
  | {
      phase: "scaled"
      originalUrl: string
      scaledUrl: string
      scaledBlob: Blob
      width: number
      height: number
      percentage: number
    }
```

### Bitwise Visualizer types (app/developer/bitwise-visualizer/_components/bitwise-visualizer-impl.tsx)

```typescript
type BitWidth = 8 | 16 | 32 | 64
type Operator = "and" | "or" | "xor" | "not" | "shl" | "shr"
type Field = "hex" | "dec" | "bin"
```

### JSON Viewer types (app/developer/json-viewer/_components/json-viewer.tsx)

```typescript
type JsonPrimitive = string | number | boolean | null
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue }
```

### LLM Usage types (app/developer/llm-usage/_components/types.ts)

```typescript
type Model = {
  id: string
  name: string
  created: number
  context_length: number
  pricing: {
    prompt: string
    completion: string
    input_cache_read: string
  }
  architecture: {
    input_modalities: string[]
    output_modalities: string[]
  }
  top_provider: {
    max_completion_tokens: number | null
  }
}

type ProviderGroup = {
  provider: string
  models: Model[]
}

type SortKey = "name" | "prompt" | "completion" | "context_length" | "created"
type SortDirection = "asc" | "desc"
type ReleaseFilter = "all" | "7d" | "30d" | "90d" | "1y"
```

### Screenshot Stitcher types (app/developer/image-editor/_components/image-stitch/types.ts)

```typescript
type ImageItem = {
  id: string
  file: File
  originalUrl: string
  element: HTMLImageElement
  naturalWidth: number
  naturalHeight: number
}

type StackDirection = "horizontal" | "vertical"

type StitchedImage = {
  url: string
  fileName: string
  width: number
  height: number
  blob: Blob
}

type ScreenshotStitcherProps = EditorToolProps
```

### OG Preview types (app/developer/og-preview/_lib/parse-og.ts, re-exported by app/developer/og-preview/_lib/fetch-og.ts)

```typescript
type OgData = {
  url: string
  title: string | null
  description: string | null
  image: string | null
  siteName: string | null
  type: string | null
  twitterCard: string | null
  twitterTitle: string | null
  twitterDescription: string | null
  twitterImage: string | null
  favicon: string | null
}

type FetchResult = { ok: true; data: OgData } | { ok: false; error: string }
```

### OpenAPI Viewer types (app/developer/openapi-viewer/_components/types.ts)

```typescript
type HttpMethod = "get" | "post" | "put" | "patch" | "delete" | "head" | "options" | "trace"

type OpenApiParameter = {
  name: string
  location: "path" | "query" | "header" | "cookie"
  required: boolean
  description: string
  schema?: unknown
  example?: unknown
}

type OpenApiRequestBody = {
  description?: string
  required?: boolean
  content: Record<string, { schema?: unknown; example?: unknown; examples?: Record<string, unknown> }>
}

type OpenApiResponse = {
  description?: string
  content?: Record<string, { schema?: unknown; example?: unknown; examples?: Record<string, unknown> }>
}

type OpenApiSecurityRequirement = Record<string, string[]>

type OpenApiSecurityScheme = {
  type: "apiKey" | "http" | "oauth2" | "openIdConnect"
  description?: string
  name?: string
  in?: "query" | "header" | "cookie"
  scheme?: string
  bearerFormat?: string
  flows?: Record<string, unknown>
  openIdConnectUrl?: string
}

type OpenApiOperation = {
  method: HttpMethod
  path: string
  operationId?: string
  summary?: string
  description?: string
  tags?: string[]
  deprecated?: boolean
  parameters?: OpenApiParameter[]
  requestBody?: OpenApiRequestBody
  responses?: Record<string, OpenApiResponse>
  security?: OpenApiSecurityRequirement[]
}

type OpenApiSpec = {
  openapi: string
  info: { title: string; version: string; description?: string }
  servers?: { url: string; description?: string }[]
  security?: OpenApiSecurityRequirement[]
  paths: Record<string, Record<string, unknown>>
  components?: {
    schemas?: Record<string, unknown>
    securitySchemes?: Record<string, OpenApiSecurityScheme>
  }
}

type EndpointGroup = {
  tag: string
  endpoints: OpenApiOperation[]
}

type ViewerState =
  | { phase: "empty" }
  | { phase: "error"; message: string }
  | { phase: "ready"; spec: OpenApiSpec; endpoints: EndpointGroup[] }

type Suggestion = {
  severity: "error" | "warning" | "info"
  message: string
  path?: string
}
```

### Gitropolis types (app/gitropolis/_components/types.ts)

```typescript
type ContributionDay = {
  date: string
  contributionCount: number
  weekday: number
  intensityLevel: number
}

type ContributionWeek = {
  contributionDays: ContributionDay[]
}

type GithubUser = {
  login: string
  name: string | null
  avatarUrl: string
}

type YearContributions = {
  year: number
  totalContributions: number
  weeks: ContributionWeek[]
}

type YearSelection = "all" | number

type AllYearsCombineMode = "archipelago" | "rings" | "almanac" | "metropolis"

type GithubData = {
  user: GithubUser
  years: YearContributions[]
}
```

### Gitropolis server action result (app/gitropolis/_lib/github.ts)

```typescript
type GithubDataResult =
  | { status: "unauthenticated" }
  | { status: "ok"; data: GithubData }
  | { status: "error"; message: string }
```

### Gitropolis share & public profile types (`app/gitropolis/_lib/share.ts`, `app/gitropolis/_lib/public-github.ts`)

```typescript
type GitropolisShareParameters = {
  origin: string
  username?: string | null
  year?: YearSelection | null
  combineMode?: AllYearsCombineMode | null
  buildingStyle?: TownBuildingStyle | null
  timeOfDay?: TimeOfDayPreset | null
}

type PublicGithubProfileData = {
  user: GithubUser
  selectedYear: YearContributions
  selectedYearSelection: YearSelection
  availableYears: number[]
  yearsByNumber: Record<number, YearContributions>
}

type PublicGithubDataResult =
  | { status: "ok"; data: PublicGithubProfileData }
  | { status: "not-found" }
  | { status: "invalid-username" }
  | { status: "error"; message: string }
```

### Procedural town types (app/gitropolis/_lib/town-types.ts)

```typescript
type Point2D = { x: number; z: number }
type TimeOfDayPreset = "morning" | "golden-hour" | "twilight"
type TownBuildingStyle = "coastal" | "kyoto" | "neo-harbor"
type RoofStyle = "gable" | "hip" | "terrace" | "dome" | "spire"
type CellKind = "water" | "courtyard" | "building"
type CourtyardFeature = "garden-tree" | "fountain" | "plaza"

type TownCellPeriod =
  | { granularity: "day"; date: string; contributionCount: number }
  | {
      granularity: "week"
      year: number
      startDate: string
      endDate: string
      contributionCount: number
      activeDayCount: number
    }
  | {
      granularity: "calendar-day"
      monthDay: string
      contributionCount: number
      activeYearCount: number
      peakYear: number | null
      peakCount: number
      startYear: number
      endYear: number
    }

type ArchipelagoIsland = {
  year: number
  totalContributions: number
  center: Point2D
  boundsRadius: number
}

type TownPaletteColor = {
  name: string
  wallHex: string
  roofHex: string
  shutterHex: string
}

type QuadCell = {
  cellIndex: number
  cornerIndices: [number, number, number, number]
  corners: [Point2D, Point2D, Point2D, Point2D]
  center: Point2D
  neighborCellIndices: [number | null, number | null, number | null, number | null]
  radiusFromCenter: number
  angleFromCenter: number
}

type TownGrid = {
  vertices: Point2D[]
  cells: QuadCell[]
  boundsRadius: number
}

type TownModel = {
  yearSelection: YearSelection
  combineMode: AllYearsCombineMode | null
  buildingStyle: TownBuildingStyle
  years: number[]
  islands: ArchipelagoIsland[]
  totalContributions: number
  grid: TownGrid
  cells: TownCell[]
  bridges: CanalBridge[]
```

### Packed transfer types (`app/gitropolis/_lib/town-packed-types.ts`)

```typescript
type MaterialBucketName = "stucco" | "roof" | "stone" | "trim" | "window" | "foliage"
type InstancePrototypeIdentifier =
  | "coastal-window-glass" | "coastal-window-frame" | "coastal-window-mullions" | "coastal-window-shutters"
  | "coastal-flower-box-pot" | "coastal-flower-box-foliage" | "coastal-flower-box-bloom"
  | "coastal-door-stone" | "coastal-door-panel" | "coastal-door-sconce"
  | "coastal-balcony-stone" | "coastal-balcony-iron"
  | "coastal-lamp-pole" | "coastal-lamp-globe"
  | "kyoto-window-shoji" | "kyoto-window-lattice" | "kyoto-lantern-body" | "kyoto-lantern-caps"
  | "neo-ribbon-glass" | "neo-ribbon-mullion" | "neo-sign-brackets" | "neo-sign-blade"
  | "neo-pylon-frame" | "neo-pylon-glow"

type PackedBucketData = {
  positions: Float32Array; normals: Float32Array; uvs: Float32Array; colors: Float32Array
  cellIndices: Float32Array; revealDelays: Float32Array; pivots: Float32Array
  windowSeeds: Float32Array; lampFlags: Float32Array; swayWeights: Float32Array
  indices: Uint32Array
}
type PackedInstanceBatch = {
  prototypeIdentifier: InstancePrototypeIdentifier; count: number
  matrices: Float32Array; colors: Float32Array | null
  cellIndices: Float32Array; revealDelays: Float32Array; pivots: Float32Array; windowSeeds: Float32Array
}
type ExactOutletAnchor = {
  cellIndex: number; x: number; y: number; z: number; revealOrder: number; phase: number
}
type PackedCoastlineSignedDistanceField = {
  rgba: Uint8Array; resolution: number; worldHalfExtent: number; maxDistanceWorld: number; fineMinWorld: number; fineMaxWorld: number
}
type PackedTownBuildResult = {
  model: TownModel
  buckets: Record<MaterialBucketName, PackedBucketData>
  instanceBatches: PackedInstanceBatch[]
  exactChimneyOutlets: ExactOutletAnchor[]
  exactWeathervaneAnchors: ExactOutletAnchor[]
  coastlineSignedDistanceField: PackedCoastlineSignedDistanceField
}
  clotheslines: AlleyClothesline[]
  boats: MooredBoat[]
  chimneyOutlets: ChimneyOutlet[]
  weathervaneAnchors: WeathervaneAnchor[]
  boundsRadius: number
  islandCenter: Point2D
  maxHeight: number
}
```

## Theme tokens

Defined in `app/globals.css` under `@theme`:

| Token | Value | Usage |
|---|---|---|
| `--font-sans` | var(--font-mali) | Primary font family |
| `--font-display` | var(--font-bricolage), var(--font-mali), ui-sans-serif, system-ui, sans-serif | Homepage display headline font family |
| `--font-inscription` | var(--font-cinzel), Georgia, serif | Inline Roman numeral inscription font on the journey timeline |
| `--color-dev-canvas` | #22272e | Page background |
| `--color-dev-surface` | #2d333b | Elevated surface |
| `--color-dev-inset` | #1c2128 | Recessed areas |
| `--color-dev-button` | #373e47 | Button background |
| `--color-dev-button-hover` | #444c56 | Button hover |
| `--color-dev-border` | #373e47 | Borders |
| `--color-dev-border-muted` | #444c56 | Subtle borders |
| `--color-dev-text` | #adbac7 | Primary text |
| `--color-dev-text-secondary` | #909dab | Secondary text |
| `--color-dev-link` | #539bf5 | Links |
| `--color-dev-accent-blue` | #539bf5 | Primary accent |
| `--color-dev-accent-green` | #57ab5a | Success |
| `--color-dev-accent-red` | #e5534b | Error |
| `--color-dev-accent-orange` | #c69026 | Warning |
| `--color-dev-accent-purple` | #b083f0 | Info |
| `--color-dev-syntax-keyword` | #f47067 | JSON keyword |
| `--color-dev-syntax-string` | #96d0ff | JSON string |
| `--color-dev-syntax-number` | #e6b450 | JSON number |
| `--color-dev-syntax-boolean` | #ff8b39 | JSON boolean |
| `--color-dev-syntax-null` | #ff8b39 | JSON null |
| `--color-dev-syntax-property` | #6cb6ff | JSON property |
| `--color-dev-syntax-punctuation` | #adbac7 | JSON punctuation |
