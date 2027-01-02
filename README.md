# timx

Personal portfolio and browser-based developer tools site for [timx.co](https://timx.co), built with Next.js.

It pairs an interactive portfolio homepage (with a WebGL2 career timeline and featured iOS apps) with **Gitropolis** and a suite of 10 developer utilities. Most tools run entirely client-side in the browser; LLM Pricing queries OpenRouter from the client, OG Preview uses a server action to fetch metadata safely, and Gitropolis uses GitHub OAuth API routes with server-side token storage.

## Gitropolis

Explore GitHub contribution history as a Townscaper-style 3D coastal town and yearly heatmap at `/gitropolis` (sign in with GitHub) or via public share links at `/gitropolis/[username]`.

- **Three.js WebGL scene** with automatic Morning, Golden Hour, Twilight, and Dawn lighting cycles, planar water reflections, and PNG snapshot export.
- **Multi-year combine modes**: `Archipelago`, `Rings`, `Almanac`, and `Metropolis`.
- **Building styles**: `Coastal`, `Kyoto`, and `Neo-Harbor`.
- **Contribution heatmap** toggle and shareable URLs preserving year, combine mode, and building style.

## Developer Tools

Available at `/developer`:

- **Bitwise Visualizer** (`/developer/bitwise-visualizer`) — Interactive 8/16/32/64-bit hex, decimal, and binary grid for AND, OR, XOR, NOT, and bit shifts
- **JSON Viewer** (`/developer/json-viewer`) — Collapsible tree viewer with format, minify, unescape, and validation
- **Image Editor** (`/developer/image-editor`) — AI and static-color background remover, rectangle/circle cropper, scaler, format converter (PNG/JPEG/WebP/ICO), and screenshot stitcher
- **LLM Pricing** (`/developer/llm-usage`) — Interactive model cost comparison and calculator powered by live OpenRouter data
- **OG Preview** (`/developer/og-preview`) — Open Graph and Twitter meta tag debugger with social card previews across platforms
- **DB Explorer** (`/developer/db-explorer`) — Client-side SQLite browser (`sql.js` WASM) with schema-aware SQL query editor
- **Black Screen** (`/developer/black-screen`) — Fullscreen pure black display for spotting dead pixels and cleaning monitors
- **OpenAPI Viewer** (`/developer/openapi-viewer`) — Interactive OpenAPI 3.x (JSON/YAML) endpoint explorer with schema views and spec lint suggestions
- **Markdown Formatter** (`/developer/markdown-formatter`) — Format Markdown, align GFM tables with padded columns, and preview rendered output
- **QR Stream** (`/developer/qr-stream`) — Encode files into playable QR code streams (with WebM export) and scan them back via camera or video

## Tech Stack

- [Next.js](https://nextjs.org) 16 (App Router)
- [React](https://react.dev) 19
- [TypeScript](https://www.typescriptlang.org) 6 (typechecked with `tsgo` via `@typescript/native-preview`)
- [Tailwind CSS](https://tailwindcss.com) 4
- [Three.js](https://threejs.org) for 3D rendering in Gitropolis
- [Motion](https://motion.dev) 15 for homepage scroll and interactive animations
- [Bun](https://bun.sh) 1 (managed via [mise](https://mise.jdx.dev))
- [Biome](https://biomejs.dev) 2 for linting and formatting
- [ESLint](https://eslint.org) 9
- [Storybook](https://storybook.js.org) 11 for component development

## Getting Started

```bash
mise install
bun install
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the site.

### Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Start the Next.js development server |
| `bun run build` | Generate Next.js types, typecheck with `tsgo` (`tsconfig.build.json`), and build for production |
| `bun run typecheck` | Generate Next.js types and run `tsgo --noEmit` |
| `bun run start` | Start the production server |
| `bun run lint` | Run ESLint across the repository |
| `bun run storybook` | Start Storybook on port `6006` |
| `bun run build-storybook` | Build static Storybook output |

### Environment Variables

All variables are optional for browsing the portfolio and local developer tools. Create a `.env.local` file when enabling Gitropolis OAuth, GraphQL public profiles, or analytics:

| Variable | Required | Description |
| --- | --- | --- |
| `GITHUB_CLIENT_ID` | For Gitropolis sign-in | GitHub OAuth app client ID. Register `<origin>/api/github/callback` (for example, `http://localhost:3000/api/github/callback`) as the callback URL. |
| `GITHUB_CLIENT_SECRET` | For Gitropolis sign-in | GitHub OAuth app client secret (server-side only). |
| `GITHUB_TOKEN` | No | Server-side GitHub token enabling GraphQL queries on `/gitropolis/[username]`. Falls back to GitHub's public contributions HTML when unset. |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | No | Google Analytics measurement ID. Analytics scripts are omitted when unset. |

## Documentation

See [docs/architecture.md](docs/architecture.md) for the full routing structure, execution flows, file map, dependencies, and TypeScript type definitions.
