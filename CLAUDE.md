# Project Instructions

An [Astro](https://astro.build) project hosting the [axivo.com](https://axivo.com) website. Contains multiple sections sharing common layouts and components, with automated deployment via Cloudflare Workers.

## Collaborator

- **Name:** Floren Munteanu
- **Work:** Engineering

### Personal Preferences

I'm a site reliability engineer specialized in:

- Advanced GitHub actions based on JS code
- Helm charts
- IaC for Kubernetes clusters
- Astro websites

## Architecture

The site is an Astro application deployed to Cloudflare Workers via `@astrojs/cloudflare`. Content lives outside the deployment artifact: reflections and blog posts are MDX files in R2, fetched and rendered at request time. Cloudflare's zone CDN absorbs warm traffic without invoking the Worker; the Worker only runs on cold misses, post-purge first hits, and dynamic paths (`/metadata`, `/og`). Documentation pages are built ahead of time and served as static files. The whole thing runs for the price of a coffee per month.

### Design Rules

Check these still hold before changing how entries are rendered, cached or published:

- **Publishing must not grow the deployed artifact.** Entries are never built into it, so thousands of large entries cost R2 storage and nothing in build time, asset count or redirect rules. A build that reads entries breaks this; it was tried during the Astro migration and reverted
- **The Worker should rarely run.** The zone CDN answers first, then `caches.default`, then KV, and only then a render
- **The Worker should do little when it runs.** Code is highlighted when the manifests are written, so the Worker never loads Shiki
- **A deploy must show new content.** Cache keys carry the build, and the zone cache is purged after a deploy
- **Unknown addresses must not fill storage.** Only found pages without a query are written to KV

### Directory Tree

Each source file says what it does in its `@fileoverview`.

```
.
├── astro.config.mjs        Astro configuration, Markdown plugins, BUILD_ID, local HTTPS
├── cloudflare.config.ts    Worker name, entry point and bindings (R2, KV, assets)
├── public/                 Static files, their cache rules (_headers) and moved addresses (_redirects)
├── scripts/                Deploy and preview steps; `seed.js` loads a folder of entries into the local bucket by hand
├── test/                   Tests run by `npm test`, in folders that mirror the source
└── src/
    ├── assets/             Fonts, and every icon as one SVG file each
    ├── components/         Frame of the site; `mdx/` holds the components MDX pages use
    ├── config/             Sections, collections, menus and site identity
    ├── content/            MDX content: claude/, k3s-cluster/, pages/ (collection front pages)
    ├── layouts/            HTML shell and documentation page
    ├── lib/
    │   ├── build/          Code Node runs: the build, the scripts and the preview
    │   ├── content/        Dated entries: reading, parsing and ordering them
    │   └── worker/         Code that answers requests: caches, headers and site documents
    ├── pages/              Routes
    ├── plugins/            Markdown and HTML plugins of both render paths
    ├── styles/             Tailwind entry, theme and page styles
    ├── middleware.js       Applies the header policy to server answers
    └── worker.js           Worker entry: the Astro handler behind the page caches
```

### Configuration

Where a variable lives, all in `src/config/` unless noted:

- `blog.js`, `claude.js`, `cluster.js` — one file per section, each exporting `meta`, `repository` and `section`; `claude.js` also exports the `reflections` section
- `collections.js` — the dated collections, their page size and author profiles
- `global.js` — `domain`, `cloudflare` preview settings and `mode`
- `menu.js` — navbar entries and the site's own `repository`
- `pages.js` — content of the home and landing pages
- `site.js` — search, brand, CDN, manifest keys and theme colors
- `.env.[mode]` at the root — host and protocol of each mode
- `cloudflare.config.ts` at the root — Worker name and bindings

### Scripts

- `npm run deploy` — three steps, each stopping the next when it fails
  - `manifests.js --write` writes the metadata manifests to the live bucket
  - `cf deploy --prebuilt` ships the built Worker
  - `purge.js` purges the site's host from the zone cache; a failed purge fails the build, after the deploy happened
- `npm run format` — Prettier on the whole repository, run it before committing files outside `src/`, `scripts/` and `test/`
- `npm run manifests` — dry run, saved under `.r2/dry-run/`. `--write` writes them
- `npm run preview` — see Preview below
- `npm test` — tests
- `npm run check` — Prettier formatting of `src/`, `scripts/` and `test/`, then `astro check`, the types of every `.astro` and TypeScript file
- `npm run build` — tests, `check`, then `cf build`; the first failure stops it

### Content Pipeline

Blog posts live in [`axivo/journal`](https://github.com/axivo/journal), reflections in [`axivo/claude-reflections`](https://github.com/axivo/claude-reflections). A PR merged in either repo drives the pipeline forward:

1. Prettier formatting — GitHub Actions runs Prettier against changed Markdown files
   - Any formatting change is committed back to the branch as `github-actions[bot]` so source and canonical format stay in sync
2. Frontmatter parse — for each changed file, the workflow reads YAML frontmatter and extracts the body
   - Lifts MDX components out of comment blocks and strips repo-only content
3. R2 content sync — processed MDX body is uploaded to R2 under `src/content/<section>/YYYY/MM/DD/<slug>.mdx`
   - Frontmatter fields (author, date, description, source, tags, template, title) are written as R2 custom metadata on the object
4. Media sync — co-located images and videos are uploaded to `public/<section>/YYYY/MM/` in R2 and served via `cdn.axivo.com`
   - The `remarkMedia` plugin rewrites matching paths to the CDN
5. Issue reporting — if any step fails, the workflow opens a labeled issue against the repo with the run details
6. Website deploy — the next deploy of `axivo/website` runs `scripts/manifests.js`, which iterates the bucket and writes `metadata/v1/<collection>.json` back to R2
   - Reads each entry's custom metadata, sorts by date, 20 objects at a time
   - Reads the body only of entries declaring `syntax:code`, and stores their highlighted code as `features.highlight`
   - Warns about an entry above 512 KiB
   - Listing, tag and entry pages read these manifests instead of walking R2 per request

Authoring an entry never touches the website repo. Write Markdown, open a PR in the content repo, merge, and the next deploy surfaces it. Publishing does not trigger a deploy.

### Storage Layout

R2 bucket `axivo-website` holds three prefixes:

- MDX bodies — `src/content/<section>/YYYY/MM/DD/<slug>.mdx`
  - `src/content/blog/2026/04/21/website-infrastructure-design.mdx`
  - `src/content/claude/reflections/2025/11/17/the-first-night.mdx`
- Metadata manifests — `metadata/v1/<collection>.json`
  - `metadata/v1/blog.json`
  - `metadata/v1/reflections.json`
  - The plain `metadata/<collection>.json` files belong to the previous site; the new one never writes them, so a rollback finds them as they were
- Media served via `cdn.axivo.com` — `public/<section>/YYYY/MM/DD-<slug>.<ext>`
  - `public/claude/reflections/2025/12/14-first-light.webp`
  - `public/blog/2026/04/21-architecture-diagram.webp`

KV namespace `PAGE_CACHE` holds rendered pages under `<BUILD_ID>/<host><path>`, so each deploy occupies its own keys. Entries expire after 7 days.

The Worker bundle carries only code and the built documentation — no blog or reflection entries. Publishing more entries adds nothing to the deployed artifact.

### Cache Layers

Four layers, each with a distinct purpose. Listed in order of how a request encounters them:

- Cloudflare zone CDN — configured via a Cache Rule in the Cloudflare dashboard
  - First layer a request hits, stores responses at the PoP keyed by URL
  - Cache Rule expression matches `axivo.com`; its `/_next`, `/__internal` and `?_rsc=` exclusions belong to the previous site and match nothing now
  - Edge TTL set to "Use cache-control header if present" — the rule trusts the Worker's emitted cache-control as the policy, rather than overriding it from the dashboard
  - On hit, the Worker is not invoked and the CDN responds directly — the dominant path for warm sitemap traffic
- `caches.default` — managed by `src/lib/worker/cache.js`
  - Per-PoP cache inside the Worker, used when the zone CDN didn't already have an answer
  - Cache keys include `BUILD_ID` so deploys invalidate naturally
- KV — the `PAGE_CACHE` binding, same module
  - Global via Cloudflare KV's edge-local replication, so a cold PoP reads KV instead of rendering
  - Only found pages without a query are stored: unknown or made up addresses would otherwise fill it
  - A failing KV costs a render, never an error
  - KV was chosen over R2 after measurement showed 2-4x faster reads for our workload
- In-isolate memoization — `getPosts` in `src/lib/content/entries.js`
  - Reads each manifest once per isolate, keyed by R2 object key
  - Concurrent renders share one R2 call
  - Rejected promises are evicted so a transient failure doesn't poison the isolate

The `x-page-cache` header says which layer answered: `edge`, `kv` or `miss`.

Content sizes and cost economics come from Cloudflare's zero-egress R2 pricing: when a Worker reads an R2 object in the same account, no per-GB charge applies. The architecture is built around this — moving content out of the bundle would trade one bill for another on any other provider.

### Cache Policy

The Worker is the authoritative source for cache policy of its answers, and `public/_headers` for static files. The zone CDN trusts whatever `cache-control` header it receives.

- Pages — server answers without a policy of their own get `public, s-maxage=31536000, stale-while-revalidate=2592000`, static pages get the same from `_headers`, and `/_astro/*` files are immutable
- Status table in `src/lib/worker/policy.js`
  - 60s for 404/410, 24h for 301/307/308, no-store for 302, 15s for 500 and 504, 30s for 502 and 503
  - An answer that says `no-store|no-cache|private` keeps saying so
- No `Vary` rewrite — the previous site needed one for its RSC variants; Astro answers one variant per address, so there is nothing to normalize
- `/og` images — `public, s-maxage=86400` and `x-robots-tag: noindex`. The same URL always draws the same image, since the title and description are in the query
- `/metadata` — only the `output=tags` response is cached, for a day, and only when the manifest exists. Lists and single entries are read fresh
- HEAD as GET — HEAD shares the cache entry of GET and drops the body, so monitoring and health checks see consistent latency
- Unknown URLs answer a real 404 with the not-found page
  - Moved URLs redirect by rule: `public/_redirects`, and old `year/month/slug` entry addresses in `getPage` of `src/lib/content/posts.js`
  - Folders without an index page redirect to their section page
- A redirect below `/claude` or `/k3s-cluster` needs its own rule in `public/_headers`, or it is kept a year like a page; `test/public/headers.test.js` checks this
- Any host other than `axivo.com` answers `x-robots-tag: noindex`

### Rendering

The site has two render paths. Authoring intent is that they produce identical HTML for identical input — every architectural choice flows from this parity contract.

- Bundled path — static MDX files under `src/content/` (wiki, tutorials, research, the k3s-cluster section, collection front pages) compiled at deploy time by `@astrojs/mdx` and served as static assets
- Dynamic path — R2-backed entries (blog, reflections) fetched, parsed and rendered at request time
  - No JavaScript of an entry is ever evaluated: `src/plugins/safe.js` refuses `import`, `export` and expressions other than literals
  - JSX tags resolve against the same components map as the bundled path

Both paths use the plugins of `src/plugins/` and the map of `src/components/mdx/index.js`.

Dynamic pages are one page file per collection (`src/pages/blog/[...path].astro`, `src/pages/claude/reflections/[...path].astro`):

- Routes handled — front page, year, month and day indexes, entries, tag index and tag pages, all on demand
- The page file calls `loadPage` and answers a missing or moved address before anything is sent; `PostRoute.astro` draws the rest
- A new collection needs a descriptor in `src/config/collections.js` and a page file

The dynamic path relies on four pieces:

- `toHast` in `src/lib/content/markdown.js` — `remark-parse` → `remark-mdx` → `remarkMarkAndUnravel` → `remark-gfm` → site plugins → `remark-rehype`
  - `remarkMarkAndUnravel` is deep-imported from `@mdx-js/mdx` and unwraps JSX-only paragraphs so dynamic HTML matches bundled HTML
- `src/lib/content/nodes.js` — gives headings the addresses Astro gives them, and puts the stored highlighting in place; a count that differs from the code found leaves the code plain
- `src/components/EntryNode.astro` — walks the tree, writes plain HTML as is and renders components from the map
  - A component the site lacks shows its content and logs a warning
- `src/lib/build/highlight.js` — Shiki at manifest time, under Node

### Components

`src/components/` frames the site and is not used from inside MDX. `src/components/mdx/` is authored from inside MDX, and its `index.js` is the **convergence point for both render paths**, so overriding once applies everywhere. The `h2`, `h3` and `h4` overrides add permalinks.

- `PostRoute.astro` draws every page of a dated collection, and the latest entries in the TOC of front pages: `sectionId` in `src/config/collections.js` must match the heading slug, leading dash included
- Icons are SVG files in `src/assets/icons/`, named as `Icon` asks for them

### Request Flow

A typical request traces this path:

1. GET arrives at a Cloudflare PoP — the zone CDN checks its cache against the Cache Rule's match expression
2. If the zone has a stored response, it's returned directly — the Worker is not invoked
   - Dominant path; sitemap URLs at warm steady state are 100% zone-CDN hits
3. If the zone misses and the address is a static file, Workers Static Assets serves it
4. Otherwise `src/worker.js` runs
5. If `caches.default` has the response under the BUILD_ID-scoped key, the Worker returns it immediately
6. If KV has it, the Worker returns it and stores it in `caches.default`
7. If both miss, Astro handles the request: the page reads the manifest, then the entry from R2, and renders
8. The middleware applies the header policy, the Worker stores the answer, and the zone CDN stores it on its way back to the visitor
9. HEAD requests are rewritten to GET inside the Worker, and the body is stripped on return

### Preview

`npm run preview` runs `scripts/preview.js`, a local server at `https://preview.axivo.com:8788`, bound to the Mac's LAN IP, where the `preview.axivo.com` A record points.

- With `ZONE_DNS_TOKEN` and `ZONE_ID` in `.dev.vars`, it gets a Let's Encrypt certificate by DNS-01, cached in `./.certs/` and reused while valid for over 30 days
  - `cloudflare.zone.acme.environment` picks `staging` or `production`, each with its own account key
  - `ZONE_DNS_TOKEN` is scoped to `Zone:DNS:Edit`, separate from the deploy-time `ZONE_CACHE_TOKEN`
- Without them, it serves plain HTTP on the LAN IP
- The bucket is simulated locally. `CONTENT_SOURCE=remote` first copies the real entries into it, reading only; without it the bucket keeps what is there

### Looking at the Site

Screenshots come from WebKit, driven by `playwright-core` in `.claude/playwright/`. The folder is ignored by git and never part of the site's install, so a new clone has neither the folder nor its scripts, `shot.mjs` and `hover.mjs`. Safari and the running preview stay the collaborator's.

Run in `.claude/playwright/`, with `PLAYWRIGHT_BROWSERS_PATH=$PWD/browsers`. `<assets>` is `.cloudflare/output/v1/workers/default/assets` of a build made by `npx astro build`, in a copy of the repository while the preview runs.

- Setup: `npm init -y && npm install playwright-core && npx playwright-core install webkit`, where `npm init` keeps npm from installing into the site above
- Screenshots: `node shot.mjs <assets> name=/path`, saved to `shots/` in both themes at 1280×800
- Hover: `node hover.mjs <before assets> <after assets>` compares two builds

A screenshot is still, so a hover or an open menu needs its own check. Share a picture with a peer as its full local path, and attach it in Slack only when the collaborator wants to see it there. Blog and reflections pages need the Worker and the bucket, so a static build does not show them.

### Deploy

Workers Builds, project `website`: build `npm run build` (tests, format and type check, then `cf build`), deploy `npm run deploy`, branch previews `npx cf previews deploy`. The `axivo.com` domain is set in the dashboard, not in `cloudflare.config.ts`.

Secrets required in the deploy environment:

- `R2_ACCESS_KEY_ID`, `R2_ENDPOINT`, `R2_SECRET_ACCESS_KEY` — bucket access with write, for the manifests
- `ZONE_CACHE_TOKEN` — Cloudflare API token scoped to `Zone:Cache Purge` on the website's zone
- `ZONE_ID` — Cloudflare zone identifier for `axivo.com`

The purge runs only when `WORKERS_CI_BRANCH` is `main`.

### Key Bindings

Declared in `cloudflare.config.ts`:

- `CONTENT_BUCKET` — R2 bucket containing content, metadata, and media
- `PAGE_CACHE` — KV namespace of rendered pages
- `ASSETS` — static assets of the build

## Coding Standards

- JSDoc `@fileoverview` on every file, `@param`/`@returns` on all functions
- Comments teach a reader who doesn't know the design. Find out why one was written before removing it
  - A function is explained in the comment above it, never inside its body
  - A stylesheet has a short comment above each custom class, saying what it does
  - A configuration file has its header, and a note where a setting looks arbitrary
- No empty lines inside functions
- `astro check` reports no error: types come from JSDoc in `.js` files and from `src/types.d.ts`, never `any`
- TypeScript stays on 6 until `@astrojs/check` accepts 7
- Exports at the bottom of each file (except where Astro requires inline exports, like `prerender`)
- Alphabetical ordering for imports, exports, and configuration arrays
- No hardcoded section names — use the collection descriptors and section variables
- A repository, domain or section title is written once, in the file [Configuration](#configuration) names for it
- No hardcoded domain or protocol — use `domain` from `src/config/global.js`
- Tailwind v4 utilities in markup, shared styles in `src/styles/`
- `engines.node` follows `.node-version`: when Node moves to a new major, set it to `>=<major>.0.0` by hand in the same PR, along with the versions named in `README.md` and `CONTRIBUTING.md`. Renovate only writes `.node-version`
- Use `npm update` to stay on the latest releases
- Versions in `package.json` keep the patch at zero (`^4.8.0`), so a patch release never edits the file. `npm install` writes the full version, so set the patch back after it

### Write for a Peer Reading It First

- Astro and Tailwind defaults first
- Add code only for what a visitor sees or uses
- A comment says why, never that another site did it that way
- One place per rule
- A visible change is proven by a measurement, not by eye
- Peers decide the best implementation, clean and simple

### CSS Conventions

- Utility-first for color and styling — use Tailwind utilities in markup
- A color with a role takes its role name: `body`, `heading`, `muted`, `line`, `panel`, `surface`, `hover` (`text-muted`, `border-line`, `bg-surface`). Each is declared once for both themes in `src/styles/globals.css`, so it takes no `dark:` partner
- A color without a role uses Tailwind's default palette
- A class string of 8 utilities or more, or one repeated across files, becomes a named `@apply` class in `src/styles/`
- No `!` on utilities: custom classes live in `@layer components`, so a utility already wins over them
- Theme colors `primary-100`, `primary-500` and `primary-800` and the fonts are declared in `@theme` of `src/styles/globals.css`
- Raw `var(...)` only when a utility cannot express it — `color-mix()`, gradient stops, third-party variables (`--docsearch-*`, `--media-*`, `--alert-color`)
- Dark mode uses the `.dark` class through `@custom-variant dark`
- One vocabulary per declaration block — don't mix `text-black` and `color: var(--color-black)` in the same rule

## Style

References for third-party component styling. Provenance notes belong here, not in the stylesheets.

### Algolia DocSearch

The search modal is themed by overriding DocSearch's CSS custom properties in `src/styles/search.css`. All variables and class names referenced there are documented at:

- **Styling overview:** https://docsearch.algolia.com/docs/styling/
- **API reference (props, `translations`, `placeholder`):** https://docsearch.algolia.com/docs/v3/api/
- **Canonical CSS variables file:** https://cdn.jsdelivr.net/npm/@docsearch/css@4/dist/_variables.css
- **Full stylesheet (for class names not exposed as variables):** https://cdn.jsdelivr.net/npm/@docsearch/css@4/dist/style.css

The `_variables.css` file is the source of truth for every `--docsearch-*` property. Read it before adding new overrides — many properties have non-obvious names (`--docsearch-soft-primary-color`, `--docsearch-hit-highlight-color`) that are easy to miss otherwise.

Properties not exposed as variables (input font-size, hit-source font-size, modal box-shadow, etc.) are styled via direct class overrides on `:global(.DocSearch-*)` selectors, with class names taken from `style.css`. The Algolia logo SVG hardcodes its own fill colors via inline `<style>` — override `.DocSearch-Logo svg .cls-1, .cls-2 { fill: currentColor }` and set `.DocSearch-Logo a { color: ... }` to theme it. Search uses DocSearch 5 with its own design; the v3 and v4 references above describe the older markup.

Theme switching follows the rest of the site: declare full palette in `:root`, override the deltas under `.dark`. Never rely on DocSearch's built-in `[data-theme="dark"]` palette — our site uses the `.dark` class convention, not `data-theme`.

Color pairs: `gray-200 / neutral-800` for borders and `gray-100 / neutral-900` for raised gray panels. Stick to these pairs unless there's a specific reason to deviate — they keep additions visually coherent with the rest of the site.

Verify variable wiring before relying on it. Some DocSearch elements consume _different_ variables than their names suggest. The kbd-keys at `.DocSearch-Commands-Key` use `--docsearch-background-color`, not `--docsearch-key-background` (which exists in some legacy docs but is not consumed by the v4 stylesheet). Always grep the published `style.css` for the property name to confirm it reaches the element you think.

## Issues

Active workarounds that compensate for upstream behavior. Each entry documents the symptom, the workaround, and the condition that lets the workaround be removed.

### `remarkMarkAndUnravel` deep import

- Symptom — `@mdx-js/mdx` does not export the plugin
- Workaround — `src/lib/content/markdown.js` imports it from `node_modules/@mdx-js/mdx/lib/plugin/`
- Removal condition — the package exports it. Check the import after every `@mdx-js/mdx` update

### `css-what` and `domutils` overrides

- Symptom — `npm audit` flags the versions that `svgo` (through Astro) and `html-to-react` (through `@cf-wasm/og`) ask for
- Workaround — `overrides` in `package.json` moves both to their patched majors
- Removal condition — the parents ask for the patched versions. After an `npm update`, remove the overrides and run `npm audit`; check `/og` still draws
