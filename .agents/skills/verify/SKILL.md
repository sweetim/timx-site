---
name: verify
description: Build/launch/drive recipe and reusable scripts for verifying changes to this Next.js site and publishing PR screenshots or GIFs.
---

# Verifying timx-site changes

## Launch

A dev server is often already running on port 3000 (check `curl -s http://localhost:3000 | head -c 500` and confirm the page belongs to `timx-site`, not another service). Next.js refuses a second `next dev` in the same dir — reuse the running `timx-site` server (Turbopack hot-reloads the working tree) instead of starting another.

Otherwise: `bun run dev` (or `bun run dev -- --port 3100` if port 3000 is occupied). For Storybook snapshots, run `bun run build-storybook` first (writes `storybook-static/`).

## Capture screenshots & GIFs

`playwright-core` is already a repo `devDependency`, and system Chromium (`/usr/bin/chromium`) plus `ffmpeg` are preinstalled — do **not** reinstall Playwright in a scratchpad or look for `~/.cache/ms-playwright`.

Use the reusable CLI at `.agents/skills/verify/scripts/capture.ts`:

```bash
# Desktop & mobile screenshots from a running Next.js server
bun .agents/skills/verify/scripts/capture.ts screenshot --url http://localhost:3000/ --viewport desktop --output /tmp/home-desktop.png
bun .agents/skills/verify/scripts/capture.ts screenshot --url http://localhost:3000/ --viewport mobile --output /tmp/home-mobile.png

# Scroll to a section, wait for a selector, or capture the full page
bun .agents/skills/verify/scripts/capture.ts screenshot --url http://localhost:3000/ --scroll-to "#things-ive-built" --wait-ms 800 --output /tmp/work.png
bun .agents/skills/verify/scripts/capture.ts screenshot --url http://localhost:3000/developer --full-page --output /tmp/developer.png

# Static Storybook story screenshot (serves storybook-static on an ephemeral port)
bun .agents/skills/verify/scripts/capture.ts screenshot --storybook-dir storybook-static --story developer-gitropolis-contributiontown--morning --wait-selector canvas --wait-ms 1500 --output /tmp/story.png

# Palette-optimized GIF capture (cleans up temporary frames automatically)
bun .agents/skills/verify/scripts/capture.ts gif --url http://localhost:3000/gitropolis --wait-selector canvas --wait-ms 1500 --frames 15 --fps 5 --width 960 --output /tmp/gitropolis.gif
```

Supported options:

- Target: `--url <url>` or both `--storybook-dir <path>` and `--story <story-id>`
- Viewport: `--viewport desktop|mobile|mobile-landscape|<width>x<height>` (default `desktop`), `--scale <number>` (default `1`), `--reduced-motion`
- Timing & interaction: `--wait-selector <css>`, `--scroll-to <css>`, `--click <css>`, `--wait-ms <milliseconds>` (default `400`), `--full-page`
- Errors: exits non-zero when console or page errors are collected unless `--allow-console-errors` is passed
- GIF: `--frames <count>` (default `15`), `--fps <number>` (default `5`), `--interval-ms <milliseconds>`, `--width <pixels>` (default `960`), `--max-colors <count>` (default `128`)

### WebGL renderer selection

`capture.ts` resolves Chromium in order (`PLAYWRIGHT_CHROMIUM_PATH`, `/usr/bin/chromium`, `/usr/bin/chromium-browser`, `/usr/bin/google-chrome`, then `~/.cache/ms-playwright`). By default (`auto`), it uses hardware GLES EGL (`--headless=new --use-gl=angle --use-angle=gles-egl --ozone-platform=headless --ignore-gpu-blocklist --no-sandbox --disable-dev-shm-usage`) when `/dev/dri/renderD128` is present and falls back to SwiftShader otherwise. Pass `--hardware-webgl` or `--software-webgl` to override.

### Custom multi-step flows

For complex interactions (file uploads, canvas drags, multi-click transitions), import the shared helpers instead of rewriting boilerplate:

```ts
import {
  createPageErrorCollector,
  encodeGifFromFrames,
  launchBrowser,
  startStaticServer,
  waitForPageSettle,
} from "./.agents/skills/verify/scripts/capture"
```

## Publish PR screenshots & GIFs

Push media to an orphan `pr-assets/<branch-name>` branch (with root `vercel.json` containing `{"git":{"deploymentEnabled":false}}`) and print ready-to-paste GitHub Markdown links:

```bash
bun .agents/skills/verify/scripts/publish-pr-assets.ts /tmp/home-desktop.png /tmp/gitropolis.gif
# Preview committed files and Markdown links without pushing:
bun .agents/skills/verify/scripts/publish-pr-assets.ts --dry-run /tmp/home-desktop.png
# Override target branch name (defaults to the current feature branch):
bun .agents/skills/verify/scripts/publish-pr-assets.ts --branch feat/my-change /tmp/home-desktop.png
```

## Gotchas

- Tool pages like `/developer/image-editor` mount all tool panels at once and hide inactive ones with CSS — plain `.first()` locators grab hidden nodes. Filter with `.locator("visible=true")`.
- Hidden `<input type="file">` everywhere: click the visible upload zone and catch the `filechooser` event instead of `setInputFiles` on a guessed input.
- Generate test images in-browser (about:blank + canvas → `toDataURL` → write file) rather than shipping fixtures.
- Collect `console`/`pageerror` events for the whole run; the app is client-heavy and errors there don't fail navigation.
