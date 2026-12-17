# Dong-Ha Shin Website

Static personal website for [dhsh.in](https://dhsh.in/).

## Stack and rendering

- Astro 7: file routes, metadata, HTML and static asset generation.
- TypeScript, React templates and Tailwind CSS.
- Public pages are complete HTML with small native DOM enhancements. They
  contain no hydrated React or Next runtime.
- Only `/scene-editor/` and `/gallery/admin/` hydrate React islands.
- ThorVG WebGPU / WebGL background; GitHub Pages deployment.

Astro renders the existing React presentation components at build time. The
two-panel layout, saved scene coordinates, mobile layout, content and URLs are
preserved. Links perform ordinary document navigation. Photo pagination and
record details work without JavaScript; native modules add photo expansion,
hover/Play/Retry audio, local scene previews and moving beams.

The portfolio and blog use still water and skip the GPU engine when the
browser reports at most two logical cores, at most 2 GB of memory, a 2G
connection or data saver. Reduced motion also keeps the scene still.
The build generates responsive WebP copies for the sidebar, publications
and photo index. The viewer and scientific figure links retain the original
targets. Editor controls load their stylesheet only on the scene editor.

## Setup

Use Node.js 24 LTS (minimum 22.12).

```sh
npm ci
npm run dev
npm run lint
npm run build
npm run start
```

`astro build` writes directly to `out/`. `scripts/document-audit.mjs` checks
the generated documents and the entire reachable public JavaScript graph,
including lazy imports, for framework leakage. It writes sizes and route
information to `out/document-build.json`. It does not rewrite HTML.

## Measuring public pages

Run `node scripts/profile-pages.mjs https://dhsh.in` with Chrome installed.
The default uses a fresh context per route, a 390px viewport, 4x CPU slowdown
and simulated 2-core / 2 GB browser hints. Append `--desktop` for 1440px at
native CPU speed. The report includes transferred bytes, paint time, long tasks
and failed requests. Compare runs on the same connection and check errors first.
The local preview server does not use the same compression as GitHub Pages.

## Structure

- `src/pages/`: Astro routes and generated photo/record/project documents.
- `src/layouts/`: shared HTML head and public native script entry.
- `src/styles/global.css`: existing site and scene styling.
- `components/`: build-time presentation and editor/admin React islands.
- `content/`: biography, publications, projects, site metadata and links.
- `data/`: published scene, record collection and track preferences.
- `lib/native/`: framework-free background, photos, audio and saved scenes.
- `scripts/`: asset preparation, development persistence, auditing and maintenance.
- `public/`: images, archived assets, `CNAME`, robots and sitemap.

Edit `content/profile.ts` for the biography, `content/publications.ts` for
research, and `content/projects.ts` for projects. Published projects get their
own static route automatically. Draft routes are not generated; GitHub Pages
serves the shared noindex `404.html` with HTTP 404 for those URLs.

## Editor and record administration

Visitor statistics and Google search reporting are documented in the
[analytics guide](docs/analytics.md).

The [scene editor guide](docs/scene-editor.md) covers image uploads, editable
text and links, multiple selection, locking, resizing, appearance and portable
JSON. Browser saves remain device-local. Commit the exported JSON to
`data/scene-layout.json` to publish it. No editor controls appear on public pages.

`/gallery/admin/` keeps its existing client-side convenience password gate
(`PUBLIC_ADMIN_PASSWORD`); it is not server authentication. Track preference
writes use a local Vite middleware during `npm run dev` only. It validates
same-origin requests and serializes file writes to `data/track-preferences.json`.
Static production has no write endpoint. Commit local changes to publish them.

The Discogs workflow checks main every three hours at 17 minutes past the hour. Set the private `DISCOGS_TOKEN`
secret at repository level or in the `github-pages` environment. The workflow
also accepts the existing environment secret `NEXT_PUBLIC_DISCOGS_TOKEN`,
mapping it only to the fetch step as `DISCOGS_TOKEN`. For local sync, set
`DISCOGS_TOKEN` and run `npm run fetch-discogs`. Unchanged copies keep the
published order and timestamp. Only a data change triggers color sorting,
a commit and a Pages build. The build generates cached 192px and 352px WebP
covers for the grid. Detail pages retain the original image. Run `npm run test:discogs` to check the comparison.
`npm run sort-by-color` and `npm run optimize-images -- --replace` remain available.

Korean vinyl labels are generated in `lib/record-labels.ts` on every public build.
The collection and preview search keep the original Discogs text. The grid,
track lists and playback status show the additional label. Discogs bilingual
titles, existing artist aliases and the editorial translations in
`data/record-english.json` supply English text. Unknown Korean text gets
a local romanized reading without credentials or network requests.
To refine a reading, add the original name and preferred spelling to
`artists`, `albums` or `tracks` in that file. Entries also apply to future
pressings with the same wording. Run `npm run test:discogs` after editing.

The primary navigation is defined in `content/site.ts`. The old `/gallery/`
bookmark redirects in HTML to `/gallery/vinyl/` and is excluded from search and the sitemap.

## Graphics and verification

ThorVG uses one canvas, tries WebGPU then WebGL, and caps rendering at DPR 1 /
921,600 pixels. Sustained load reduces resolution and beam count before frame
rate. Scrolling never pauses it. Hidden tabs and reduced motion stop scheduling;
GPU failure retains a readable static background. WASM is served locally.

```sh
npm run test:server
npm run test:visual
npm run test:zoom
```

The Playwright server builds a test-only fixture with frozen beam time.
Linux screenshots require `PLAYWRIGHT_ALLOW_SOFTWARE_WEBGL=1`. If providing
`PLAYWRIGHT_BASE_URL` yourself, serve a `DOCUMENT_VISUAL_TEST=1` build.
The Pages workflow rejects that flag. Do not replace Linux snapshots with
Windows screenshots. `PLAYWRIGHT_CHANNEL=chrome` selects installed Windows
Chrome for hardware GPU checks. `test:zoom` checks actual browser zoom.
Visual tests freeze `tests/visual-layout.fixture.json` (the composition used by
the existing baselines); geometry and functional tests also cover the current
published layout. Linux CI pins Ubuntu 24.04 and `tests/fontconfig.conf` to
match baseline font metrics. New owner uploads do not silently refresh snapshots.
The font profile reads DejaVu from `/usr/share/fonts/truetype/dejavu` and only
`NotoSansCJK-Regular.ttc` from `.visual-baseline/baseline-fonts/`; CI prepares
that folder. This excludes host-specific CJK serif/bold substitutions.
See [document behavior and earlier measurements](docs/document-web/README.md);
earlier timing measurements are not new Astro performance results.

## Deployment and environment

### Studio and publishing on Vercel

[Studio](https://studio.dhsh.in/studio/) uses the separate `dhsh-studio` project.
Vercel tracks `main` and checks [the Studio build inputs](scripts/ignore-studio-build.mjs)
before installing dependencies. Studio, preview, comment API and shared build changes
deploy automatically. Photo, vinyl, home navigation and documentation changes alone
skip the build. See the [publishing guide](publishing/README.md#production-authoring-deployment)
for the filter test and manual rebuild instructions.

### Public website on GitHub Pages

Push to `main`; GitHub Actions uses Node 24 to build and deploy `out/` to
Pages. `public/CNAME` retains the domain. Set `PUBLIC_BASE_PATH=/subpath`
before building for a subdirectory deployment. Local static test serving with
`scripts/serve-documents.mjs` accepts the same variable.

Optional analytics uses `PUBLIC_ENABLE_ANALYTICS=true` and
`PUBLIC_GA_MEASUREMENT_ID=G-...`. The workflow maps the existing repository
admin-password secret to `PUBLIC_ADMIN_PASSWORD`, so no secret rename is needed.
Never put Discogs API tokens in public environment variables; collection sync
uses `DISCOGS_TOKEN`.
