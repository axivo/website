# Project Instructions

A Next.js monorepo hosting the [axivo.com](https://axivo.com) website. Contains multiple sections sharing a common [Nextra](https://nextra.site) docs theme, with automated deployment via Cloudflare Workers.

## Collaborator

- **Name:** Floren Munteanu
- **Work:** Engineering

### Personal Preferences

I'm a site reliability engineer specialized in:

- Advanced GitHub actions based on JS code
- Helm charts
- IaC for Kubernetes clusters
- Next.js/Nextra static websites

## Architecture

The site is a static Next.js/Nextra application deployed to Cloudflare Workers via OpenNext. Content lives outside the deployment artifact: reflections and blog posts are MDX files in R2, fetched and rendered at request time. Cloudflare's zone CDN absorbs warm traffic without invoking the Worker; the Worker only runs on cold misses, post-purge first hits, and dynamic paths (RSC, internal endpoints). The whole thing runs for the price of a coffee per month.

### Directory Tree

```
.
├── mdx-components.js                      Next.js canonical MDX entry point (merges Nextra + package + overrides)
├── next.config.mjs                        Next.js config, wraps Nextra, initializes OpenNext for dev
├── open-next.config.ts                    OpenNext adapter config (KV incremental cache from src/utils/cache.js)
├── postcss.config.mjs                     PostCSS config for Tailwind v4
├── wrangler.jsonc                         Cloudflare Worker bindings (R2, KV, assets, images, services)
├── package.json                           Workspace root, npm scripts (prebuild, build, deploy, preview)
├── packages/
│   └── website/                           Local @axivo/website package with subpath exports
│       ├── package.json                   Subpath exports map (./assets, ./blog, ./claude, …)
│       ├── index.js                       Shared components and utilities
│       ├── assets.js                      Re-export of the build-time asset copy helper
│       ├── blog.js                        Blog collection factory and variables
│       ├── claude.js                      Claude section factory and variables
│       ├── cluster.js                     K3s section variables
│       ├── global.js                      Domain, cloudflare, repository, crawlers constants
│       ├── menu.js                        Re-export of the build-time menu/icon registry
│       ├── page.js                        Re-export of the dynamic Page factory and parseMdx pipeline
│       ├── remark.js                      Server-only remark plugin re-exports for prebuild and dynamic render
│       ├── sitemap.js                     Re-export of sitemap helpers (entry timestamps, route extraction, formatting)
│       └── theme.js                       Re-export of Nextra's HeadPropsSchema for theme-aware defaults
├── public/                                Static assets organized by section (home/, claude/, k3s-cluster/)
│   └── _headers                           Cloudflare Workers Static Assets cache rules (e.g. /_next/static/* immutable)
├── scripts/
│   ├── deploy.js                          Deploy-time: KV purge, asset copy, wrangler deploy, edge purge
│   ├── prebuild.js                        Build-time: generates menu registry, timestamps, R2 manifests
│   ├── preview.js                         Local dev: issues Let's Encrypt cert via Cloudflare DNS-01, asset copy, runs Wrangler over HTTPS
│   └── worker.js                          Runtime: Worker entry, wraps OpenNext with caches.default
└── src/
    ├── app/                               Next.js app routes with section layouts
    │   ├── _meta.js                       Hides the index page from the navbar's top-level Nextra menu
    │   ├── layout.jsx                     Root HTML shell, ThemeProvider/ThemeScript, ViewTransition wrapping
    │   ├── apple-icon.png                 Static metadata file copied to .open-next/assets/ at build
    │   ├── favicon.ico                    Static metadata file (OpenNext copies natively)
    │   ├── icon.svg                       Static metadata file copied to .open-next/assets/ at build
    │   ├── icon1.png                      192x192 PWA icon referenced by manifest
    │   ├── icon2.png                      512x512 PWA icon referenced by manifest
    │   ├── manifest.js                    Web app manifest route handler (PWA metadata)
    │   ├── not-found.jsx                  Site-wide 404 page (re-exports NotFound)
    │   ├── opengraph-image.png            Static metadata file used as default OG image
    │   ├── robots.js                      Robots.txt route handler with crawler rules and sitemap URL
    │   ├── sitemap.js                     Root sitemap.xml route handler covering every section
    │   ├── (home)/                        Route group for the home section
    │   │   ├── layout.jsx                 Home section docs Layout with navbar/sidebar/footer
    │   │   ├── page.css                   Section-scoped CSS imported by route handlers
    │   │   ├── [[...mdxPath]]/page.jsx    Catch-all dynamic page handler for bundled MDX
    │   │   └── metadata/route.js          R2 metadata API endpoint (single object, full collection manifest, or `output=tags` counts)
    │   ├── blog/                          Blog section
    │   │   ├── layout.jsx                 Blog section docs Layout
    │   │   └── [[...mdxPath]]/page.jsx    Delegates to renderPage factory bound to blog collection
    │   ├── claude/                        Claude section
    │   │   ├── layout.jsx                 Claude section docs Layout (dual logo navbar)
    │   │   ├── sitemap.js                 Claude-scoped sitemap.xml route handler
    │   │   └── [[...mdxPath]]/page.jsx    Delegates to renderPage factory bound to reflections collection
    │   └── k3s-cluster/                   K3s Cluster section
    │       ├── layout.jsx                 K3s section docs Layout (dual logo navbar)
    │       └── [[...mdxPath]]/page.jsx    Catch-all dynamic page handler for bundled MDX
    ├── build/                             Prebuild outputs imported as source (gitignored)
    │   ├── menu.js                        Menu and icon registry from prebuild
    │   └── timestamps.json                Last-modified timestamps from git history
    ├── components/                        Structural and navigational React components
    │   ├── Blog.jsx                       Binds the Post.jsx helpers to the blog collection descriptor
    │   ├── ExploreMenu.jsx                Subnavbar action dropdown wiring _menu actions to Nextra hooks
    │   ├── FeatureCard.jsx                Responsive card grid and individual feature card for landing pages
    │   ├── FeatureCard.module.css
    │   ├── Footer.jsx                     Site-wide footer with copyright and trademark notice
    │   ├── Footer.module.css
    │   ├── Hero.jsx                       Full-width landing hero with gradient title and theme-aware image
    │   ├── Hero.module.css
    │   ├── JsonLd.jsx                     Schema.org structured data emitter for site and entry pages
    │   ├── Meta.jsx                       Author and date strip displayed below entry titles
    │   ├── Meta.module.css
    │   ├── Navbar.jsx                     Sticky header shell replacing Nextra's navbar
    │   ├── Navbar.module.css
    │   ├── NavbarMenu.jsx                 Reusable dropdown with click-outside dismissal for nav menus
    │   ├── NavbarMenu.module.css
    │   ├── NavbarMenuItems.jsx            Walks Nextra's page map and renders nav links and dropdown menus
    │   ├── NavbarMenuItems.module.css
    │   ├── NotFound.jsx                   Theme-aware 404 page matching Next.js default styling
    │   ├── Page.jsx                       Page handler factory combining bundled MDX with R2-backed entries
    │   ├── Post.jsx                       Collection-agnostic post fetching, listing, and pagination helpers
    │   ├── PostCard.jsx                   Renders a single entry card with title, meta, description, and tags
    │   ├── PostCard.module.css
    │   ├── PostPage.jsx                   Client-side paginator updating TOC and scroll-spy on page change
    │   ├── PostPage.module.css
    │   ├── PostRelated.jsx                Renders related-entry FeatureCards at the bottom of an entry page
    │   ├── PostRelated.module.css
    │   ├── Reflection.jsx                 Binds the Post.jsx helpers to the reflections collection descriptor
    │   ├── Search.jsx                     Algolia DocSearch trigger replacing Nextra's Pagefind
    │   ├── Search.module.css
    │   ├── Subnavbar.jsx                  Sticky breadcrumb bar with Explore button below the navbar
    │   ├── Subnavbar.module.css
    │   ├── Tag.jsx                        Tags grid rendering content-sized pills with entry counts
    │   ├── Tag.module.css
    │   ├── ThemeProvider.jsx              Client wrapper for next-themes plus pre-paint ThemeScript
    │   └── mdx/                           Components authored inside MDX content
    │       ├── Button.jsx                 Wraps Nextra's Button with block-level spacing for standalone use
    │       ├── Button.module.css
    │       ├── Callout.jsx                GitHub-alert callouts plus a quote variant with attribution
    │       ├── Callout.module.css
    │       ├── Icon.jsx                   Resolves an icon spec against the prebuild-generated react-icons registry
    │       ├── Icon.module.css
    │       ├── Image.jsx                  Theme-aware image with optional card template and caption
    │       ├── Image.module.css
    │       ├── List.jsx                   Ordered and unordered list overrides with custom indent
    │       ├── List.module.css
    │       ├── PageTitle.jsx              H1 override emitting page title plus blog-template author bar
    │       ├── PageTitle.module.css
    │       ├── renderers/                 Per-MDAST-node renderers for the dynamic safe-mdx pipeline
    │       │   ├── alert.js               Routes GFM alert blockquotes to Callout, mirroring withGitHubAlert
    │       │   ├── code.js                Injects precomputed shiki HTML for fenced blocks via cursor
    │       │   ├── footnoteReference.js   Renders footnote refs as numbered superscript links
    │       │   ├── footnotes.js           MDAST preprocessor that numbers footnote refs and appends the section
    │       │   ├── footnotesSection.js    Renders the synthetic footnotes section appended by the preprocessor
    │       │   ├── footnotesSection.module.css
    │       │   ├── image.js               Routes markdown images through the CDN-aware Image component
    │       │   ├── inlineCode.js          Injects precomputed shiki HTML for inline code with {:lang} hints
    │       │   ├── list.js                Renders task-list containers with the contains-task-list class
    │       │   ├── list.module.css
    │       │   ├── listItem.js            Unwraps leading paragraph and emits the task checkbox when present
    │       │   ├── listItem.module.css
    │       │   ├── node.js                Per-render dispatcher factory closing over highlighted-code arrays
    │       │   └── table.js               Splits header from body and applies per-column alignment
    │       ├── SourceCode.jsx             Module-scoped store bridging MDX wrapper and Subnavbar Explore
    │       ├── Steps.jsx                  Wraps headings as numbered or bullet step markers
    │       ├── Steps.module.css
    │       ├── utils.js                   Resolves CDN paths for Image and Video media sources
    │       ├── Var.jsx                    Inline variable rendered as code, link, or plain text
    │       ├── Video.jsx                  Plyr-backed media embed for HTML5, YouTube, and Vimeo
    │       └── Video.module.css
    ├── config/                            Section-scoped and global configuration variables
    │   ├── blog.js                        Blog meta (source, description, etc.)
    │   ├── claude.js                      Claude meta (source, plugins, reflections, skills)
    │   ├── cluster.js                     K3s Cluster meta (source, OS versions)
    │   └── global.js                      Site meta (algolia, cloudflare, crawlers, domain, ttl, assets list)
    ├── content/                           MDX content organized by section with Nextra page maps
    ├── styles/                            Global Tailwind styles
    │   ├── globals.css                    Tailwind v4 entry, dark variant, custom variants
    │   ├── markdown.css                   Markdown-specific overrides for Nextra defaults
    │   └── navbar.css                     Navbar-specific style additions
    └── utils/                             Build-time and runtime utility helpers
        ├── assets.js                      Copies metadata files (images, prerendered routes) into .open-next/assets/
        ├── cache.js                       KV incremental cache for OpenNext, leaves out not-found results
        └── sitemap.js                     Sitemap helpers (entry timestamps, route extraction, W3C datetime formatting)
```

### Scripts

Four scripts in `scripts/`, each running at a different lifecycle stage:

- `deploy.js` — deploy-time, runs after `next build` and `opennextjs-cloudflare build`. Orchestrates the deploy:
  - KV cache purge through the currently-deployed Worker's internal endpoint
  - Asset copy via `copyAssets()` — copies metadata images and prerendered routes into `.open-next/assets/` so Workers Static Assets serves them directly
  - `wrangler deploy` to ship the new Worker
  - Edge cache purge for configured route prefixes
- `prebuild.js` — build-time, runs before `next build`. Generates the artifacts the build depends on:
  - Menu and icon registry at `src/build/menu.js`
  - Timestamps map at `src/build/timestamps.json` from git history
  - Metadata manifests uploaded to R2 for each collection
- `preview.js` — local dev, runs via `npm run preview`. Produces a LAN-accessible HTTPS preview server:
  - Issues a Let's Encrypt certificate via ACME DNS-01, using the Cloudflare API to manage the challenge TXT record
  - Caches the PEMs under `./certs/` and reuses them until the renewal threshold
  - Builds the OpenNext bundle, runs `copyAssets()` to mirror the deploy-time asset copy, then runs `opennextjs-cloudflare preview` over HTTPS bound to the Mac's LAN IP
  - Falls back to plain HTTP when Cloudflare credentials are missing
- `worker.js` — runtime, the Worker entry point. Wraps OpenNext with the request-time caching and policy layer:
  - `caches.default` layer scoped by `BUILD_ID` so deploys invalidate naturally
  - `Vary` normalization on cacheable responses so the zone CDN accepts them
  - Status-keyed `cache-control` policy applied to responses leaving the Worker
  - Internal `/__internal/purge-kv-cache` endpoint for the deploy-time KV purge

### Content Pipeline

Blog posts live in [`axivo/journal`](https://github.com/axivo/journal), reflections in [`axivo/claude-reflections`](https://github.com/axivo/claude-reflections). A PR merged in either repo drives the pipeline forward:

1. Prettier formatting — GitHub Actions runs Prettier against changed Markdown files
   - Any formatting change is committed back to the branch as `github-actions[bot]` so source and canonical format stay in sync
2. Frontmatter parse — for each changed file, the workflow reads YAML frontmatter and extracts the body
   - Lifts MDX components out of comment blocks and strips repo-only content
3. R2 content sync — processed MDX body is uploaded to R2 under `src/content/<section>/YYYY/MM/DD/<slug>.mdx`
   - Frontmatter fields (author, date, description, source, tags, template, title) are written as R2 custom metadata on the object
4. Media sync — co-located images and videos are uploaded to `public/<section>/YYYY/MM/` in R2 and served via `cdn.axivo.com`
   - The `<Image>` component rewrites matching paths to the CDN at render time
5. Issue reporting — if any step fails, the workflow opens a labeled issue against the repo with the run details
6. Website deploy — the next deploy of `axivo/website` runs `scripts/prebuild.js`, which iterates the bucket and writes `metadata/<collection>.json` back to R2
   - Reads each entry's custom metadata, sorts by date
   - Listing and tag pages read these manifests instead of walking R2 per request

Authoring an entry never touches the website repo. Write Markdown, open a PR in the content repo, merge, and the next deploy surfaces it.

### Storage Layout

R2 bucket `axivo-website` holds three prefixes:

- MDX bodies — `src/content/<section>/YYYY/MM/DD/<slug>.mdx`
  - `src/content/blog/2026/04/21/website-infrastructure-design.mdx`
  - `src/content/claude/reflections/2025/11/17/the-first-night.mdx`
- Metadata manifests — `metadata/<collection>.json`
  - `metadata/blog.json`
  - `metadata/reflections.json`
- Media served via `cdn.axivo.com` — `public/<section>/YYYY/MM/DD-<slug>.<ext>`
  - `public/claude/reflections/2025/12/14-first-light.webp`
  - `public/blog/2026/04/21-architecture-diagram.webp`

KV namespace `NEXT_INC_CACHE_KV` holds OpenNext's rendered-HTML cache, keyed by `BUILD_ID` so each deploy occupies its own namespace. Entries are stored as `<BUILD_ID>/<sha256-of-route>` and accessed via the `NEXT_INC_CACHE_KV` Worker binding.

The Worker bundle itself carries only code — no content. Publishing more entries adds nothing to the deployed artifact.

### Cache Layers

Four layers, each with a distinct purpose. Listed in order of how a request encounters them:

- Cloudflare zone CDN — configured via a Cache Rule in the Cloudflare dashboard
  - First layer a request hits, stores responses at the PoP keyed by URL
  - Cache Rule expression matches `axivo.com` and excludes `/_next/data`, `/__internal`, and RSC requests (`?_rsc=` query string)
  - Edge TTL set to "Use cache-control header if present" — the rule trusts the Worker's emitted cache-control as the policy, rather than overriding it from the dashboard
  - On hit, the Worker is not invoked and the CDN responds directly — the dominant path for warm sitemap traffic
- `caches.default` — managed by `scripts/worker.js`
  - Per-PoP cache inside the Worker, used when the zone CDN didn't already have an answer
  - Cache keys include `BUILD_ID` so deploys invalidate naturally
  - RSC and prefetch requests bypass this layer to avoid serving HTML to clients expecting an RSC stream
- OpenNext incremental cache (KV) — configured in `open-next.config.ts` via `kvIncrementalCache`, backed by the `NEXT_INC_CACHE_KV` binding in `wrangler.jsonc`
  - Not-found results are never stored: `src/utils/cache.js` wraps the KV cache and skips entries with status 404, since every unknown path would otherwise add an entry that never expires
  - `meta.ttl` does not apply here, it only sets the policy of responses leaving the Worker
  - Global via Cloudflare KV's edge-local replication
  - Persists rendered HTML across PoPs; when any edge has a cold `caches.default`, OpenNext reads prerendered HTML from KV instead of re-rendering
  - KV was chosen over R2 after measurement showed 2-4x faster reads for our workload
- In-isolate memoization — implemented in `src/components/Post.jsx` via `getMetadata`
  - Caches the manifest fetch per-isolate using a module-scoped `Map` keyed by R2 object key
  - Concurrent renders share one R2 call
  - Rejected promises are evicted so a transient failure doesn't poison the isolate

Content sizes and cost economics come from Cloudflare's zero-egress R2 pricing: when a Worker reads an R2 object in the same account, no per-GB charge applies. The architecture is built around this — moving content out of the bundle would trade one bill for another on any other provider.

### Cache Policy

The Worker is the authoritative source for cache policy across all responses. The zone CDN trusts whatever `cache-control` header the Worker sends. Four pieces of policy live in `scripts/worker.js`:

- `Vary` normalization — OpenNext emits `Vary: RSC, Next-Router-State-Tree, ...` on prerendered pages, which Cloudflare's CDN refuses to cache
  - The Worker overwrites `Vary` to `Accept-Encoding` on cacheable responses before returning to the zone, which the CDN honors
  - RSC and prefetch requests bypass this code path entirely, so the original `Vary` is preserved where it matters semantically
- `meta.ttl` and `setTtl` — status-keyed table in `src/config/global.js` sets per-status `cache-control` policy on responses leaving the Worker
  - 60s for 404/410, 24h for 301/307/308, no-store for 302 and 500, 15s to 30s for 502, 503 and 504
  - For 3xx/4xx, origin retains opt-out via `no-store|no-cache|private`
  - For 5xx the rewrite is unconditional — a safety floor that origin cache-control cannot override
  - Adding or changing policy is a one-line edit to the `meta.ttl` map
- `/og` images — `src/app/og/route.js` sends `public, s-maxage=86400`, replacing the `max-age=0` that `ImageResponse` sets by default, and `x-robots-tag: noindex`
  - The same URL always draws the same image, since the title and description are in the query
  - Keep `s-maxage` first: the Worker reads the first `max-age` or `s-maxage` it finds
- `/metadata` — only the `output=tags` response sends `public, s-maxage=86400`, and only when the manifest exists
  - The full manifest stays uncached, since `next build` reads it to decide which pages to prerender
- HEAD as GET — HEAD requests are rewritten to GET internally for cache lookup and origin fetch, then the body is stripped on return
  - Routes around an OpenNext bug where HEAD on cold-cache state returns 503
  - Lets HEAD share cache state with GET so monitoring and health checks see consistent latency
- Unknown URLs answer a real 404 with the not-found page, edge-cached for 60s via `meta.ttl[404]`
  - Moved URLs redirect by rule: `redirects` in `src/config/`, and old `year/month/slug` entry addresses in `Page.jsx`
  - Folders without an index page redirect to their section page

### Rendering

The site has two render paths. Authoring intent is that they produce identical HTML for identical input — every architectural choice flows from this parity contract.

- Bundled path — static MDX files under `src/content/` (wiki, tutorials, home, the k3s-cluster section) compiled at deploy time by Nextra's MDX loader and served as Workers Static Assets
  - JSX components imported in MDX are resolved at compile time against the components map
- Dynamic path — R2-backed entries (blog, reflections) fetched, parsed to MDAST, and rendered at request time via [`safe-mdx`](https://www.npmjs.com/package/safe-mdx)
  - `safe-mdx` is a constrained renderer that walks the MDAST and resolves JSX tags against the same components map without executing arbitrary JavaScript
  - Security boundary stays on the Worker side; authoring ergonomics match the bundled path

Dynamic pages use a shared factory in `src/components/Page.jsx`:

- Routes handled — reflection entries, blog entries, tag pages, and index pages (year, month, day)
- Inputs the factory takes
  - Source descriptor — path and title for the section
  - Collection descriptor — R2 prefix, route path, section metadata
- Outputs the factory returns — Next.js page exports (`generateMetadata`, `generateStaticParams`, `Page`)
- Prerendered vs on-demand
  - `generateStaticParams` prerenders section roots and year/month/day indexes
  - Individual entries and tag pages render on-demand, cached afterward in KV

MDX rendering on the dynamic path relies on four pieces:

- `parseMdx` in `src/components/Page.jsx` — runs the unified pipeline `remark-parse` → `remark-mdx` → `remarkMarkAndUnravel` → `remark-gfm` → `remarkMermaid`
  - `remarkMarkAndUnravel` is deep-imported from `@mdx-js/mdx` and unwraps JSX-only paragraphs so dynamic HTML matches bundled HTML
  - Output is an MDAST tree handed to safe-mdx
- `safe-mdx` — walks the MDAST and emits React, resolving JSX tags against the components map from `mdx-components.js`
  - No arbitrary JavaScript is ever evaluated
- `renderers/` at `src/components/mdx/renderers/` — per-MDAST-node-type dispatch registry
  - Dispatcher is built by `createDispatch` in `node.js` and passed to safe-mdx as its `renderNode` hook
  - Each handler covers one node type (alert blockquotes, fenced code, footnote refs, footnotes section, markdown images, inline code with `{:lang}` hints, task-list containers, list items, tables)
  - Handlers that return undefined fall back to safe-mdx's default rendering
  - Adding a new node type means adding one file to `renderers/` and one entry to the registry in `node.js`

The bundled path runs Nextra's standard compile pipeline, which already includes `remark-mark-and-unravel` and `rehype-pretty-code`, so its output is the structural baseline the dynamic path is shaped against.

### Components

Components live in two directories with distinct roles. The directory tree above lists every file with a one-line purpose; the notes below capture how the pieces fit together.

`src/components/` — structural and navigational pieces that frame the site, not used from inside MDX:

- `Page.jsx` — factory for R2-backed dynamic entries, owns the `parseMdx` pipeline and the `getMetadata` memoization
- Splices the latest entries into the TOC of collection-root MDX pages
  - Each page (e.g. `src/content/blog/index.mdx`, `src/content/claude/reflections/index.mdx`) exports `postsSectionId` and `postsPageSize`
  - `Page.jsx` finds the TOC item whose id equals `postsSectionId` and inserts up to `postsPageSize` entries underneath
  - The id must match the heading slug Nextra emits — when the heading starts with a JSX element like `<Icon />`, the slug carries a leading dash (e.g. `-latest-entries`) and `postsSectionId` must include it

`src/components/mdx/` — components authored from inside MDX, plus the dynamic-path renderers:

- Top-level `.jsx` files (Button, Callout, Icon, Image, List, PageTitle, SourceCode, Steps, Var, Video) — MDX-authored components shared between bundled and dynamic paths via the components map, the override layer over Nextra's primitives
- `utils.js` — shared CDN path resolver used by Image and Video
- `renderers/` — dynamic-path dispatch registry, each file handles one MDAST node type that needs custom rendering on the safe-mdx path
  - `node.js` builds the per-render dispatcher via `createDispatch`
  - `footnotes.js` is a co-located MDAST preprocessor that runs before safe-mdx visits the tree, numbering footnote refs and appending the synthetic Footnotes section consumed by `footnotesSection.js`
  - See the Rendering section above for the architecture

The `mdx-components.js` file at the repo root is Next.js's canonical MDX entry point and the **convergence point for both render paths** — both consult the same map, so overriding once applies everywhere. It merges three sources plus our overrides:

- Nextra's docs theme components — headings, code blocks, tables, the default rendering surface
- Nextra's built-in primitives (`Banner`, `Bleed`, `Cards`, `Collapse`, `FileTree`, `Tabs`) — explicitly added to the map so the dynamic path resolves them
  - The bundled path resolves them via ESM imports at compile time, so this only matters for safe-mdx
- The website package's shared components — everything exported from `@axivo/website`
- Overrides applied on top
  - `Button` replaced with our wrapper (`./src/components/mdx/Button`) for block-level spacing
  - `blockquote` wrapped with Nextra's `withGitHubAlert` so the bundled path routes alert syntax to Callout (the dynamic path uses `renderers/alert.js` for the same behavior)
  - `h1` replaced with `PageTitle` (adds author/date bar)
  - `Mermaid` added so fenced mermaid blocks transformed by `remarkMermaid` resolve at render time
  - `ol` and `ul` replaced with `Ordered` and `Unordered` (asymmetric indentation tuning)
  - `wrapper` extended to inject source-code context and timestamp metadata

The `@axivo/website` package at `packages/website/` re-exports components and section configuration under subpath imports:

- `@axivo/website` — shared components and utilities for any section (client-safe)
- `@axivo/website/assets` — build-time asset copy helper used by `deploy.js` and `preview.js`
- `@axivo/website/blog` — blog collection factory and variables
- `@axivo/website/claude` — Claude section factory and variables (reflections collection)
- `@axivo/website/cluster` — K3s section variables
- `@axivo/website/global` — algolia, cloudflare, crawlers, domain, ttl, asset list constants
- `@axivo/website/menu` — build-time-generated menu and icon registry
- `@axivo/website/page` — re-export of the dynamic Page factory (`renderPage`) and parseMdx pipeline
- `@axivo/website/remark` — server-only remark plugin re-exports for prebuild and dynamic render (kept separate from the main barrel because pulling in client-side components like Breadcrumb in a Node script breaks resolution)
- `@axivo/website/sitemap` — sitemap helpers (entry timestamps, route extraction, W3C datetime formatting)
- `@axivo/website/theme` — re-export of Nextra's HeadPropsSchema for theme-aware defaults

Each section-scoped entry point lets a section's code import only what it needs without pulling in other sections' config.

### Request Flow

A typical request traces this path:

1. GET arrives at a Cloudflare PoP — the zone CDN checks its cache against the Cache Rule's match expression
2. If the zone has a stored response, it's returned directly — the Worker is not invoked
   - Dominant path; sitemap URLs at warm steady state are 100% zone-CDN hits
3. If the zone misses, the Worker wrapper in `scripts/worker.js` runs
4. If `caches.default` has the response under the BUILD_ID-scoped key, the Worker returns it immediately
5. If both caches miss, OpenNext handles the request
   - Static asset routes resolve from bundled HTML
   - Dynamic routes enter the `renderPage` factory in `src/components/Page.jsx`
6. Dynamic entry renders — fetch MDX from R2, parse to MDAST, render via `safe-mdx`, wrap in the Nextra docs layout
7. The Worker normalizes `Vary` and applies `setTtl` if the response status warrants it, then stores the result in `caches.default` (for this edge) and returns it
   - OpenNext also stores in the KV incremental cache for other edges
   - The zone CDN stores the response on its way back to the visitor
8. RSC and prefetch requests skip the zone CDN (excluded by the Cache Rule's `?_rsc=` filter) and bypass `caches.default` inside the Worker, always re-rendering
   - Caching one variant under a URL breaks clients expecting the other
9. HEAD requests are rewritten to GET inside the Worker for cache lookup and origin fetch, then the body is stripped on return

### Preview

The `npm run preview` command runs `scripts/preview.js`, which produces a local dev server reachable at `https://preview.axivo.com:8787` with a browser-trusted Let's Encrypt certificate. Two paths depending on whether Cloudflare credentials are present:

1. Credentials present (`ZONE_DNS_TOKEN` and `ZONE_ID` set in `.dev.vars`)
   1. Cert lifecycle — checks `./certs/` for a cached cert
      - Reuses if validity is more than 30 days out and the issuer matches the configured `cloudflare.zone.acme.environment` (`staging` or `production`)
      - Otherwise issues a fresh cert via ACME using the [`acme-client`](https://www.npmjs.com/package/acme-client) library against Let's Encrypt directly
   2. DNS-01 challenge — uses the Cloudflare API to write the challenge TXT record at `_acme-challenge.preview.axivo.com`
      - Waits 10 seconds for Cloudflare's authoritative NS to publish (matching certbot's default `propagation_seconds`)
      - Tells Let's Encrypt the challenge is ready, and deletes the TXT record after validation
   3. Account keys — namespaced per environment (`certs/account.staging.key`, `certs/account.production.key`) so flipping `cloudflare.zone.acme.environment` between staging and production never crosses accounts
   4. Wrangler — builds the OpenNext bundle, then spawns `opennextjs-cloudflare preview` bound to the Mac's LAN IP with `--local-protocol https`, `--https-cert-path`, and `--https-key-path`
      - The `preview.axivo.com` A record points at the LAN IP, so Safari resolves the hostname → connects to the LAN IP → SNI matches the cert → green padlock
2. Credentials missing — logs a notice and runs the preview server in plain HTTP on the LAN IP
   - Useful for fresh clones that haven't set up the Cloudflare token yet

Secrets required in `.dev.vars` for the HTTPS path:

- `ZONE_DNS_TOKEN` — Cloudflare API token scoped to `Zone:DNS:Edit` on the website's zone, used to manage the ACME challenge TXT record. Independent from the deploy-time `ZONE_CACHE_TOKEN` so dev and prod credentials rotate separately.
- `ZONE_ID` — Cloudflare zone identifier for `axivo.com`, passed to every DNS API call.

### Deploy

The `npm run deploy` command runs `scripts/deploy.js`, which performs four steps in order:

1. KV purge — calls the currently-deployed Worker's internal `/__internal/purge-kv-cache` endpoint with a shared secret (`KV_PURGE_SECRET`), one batch of keys per call until no cursor is returned
   - The Worker uses its own KV binding to delete every key from the previous build
   - No Cloudflare API token needed
2. Asset copy — calls `copyAssets()` from `@axivo/website/assets`, which mirrors OpenNext's favicon special case for the rest of the metadata files
   - Copies images from `src/app/` and prerendered route output from `.next/server/app/<file>.body` into `.open-next/assets/`
   - Workers Static Assets serves them directly, bypassing OpenNext's route handlers and the `cache-control: max-age=0` they ship
3. Wrangler deploy — ships the new Worker
   - OpenNext's deploy step populates the KV namespace with the new build's prerendered pages
4. Edge cache purge — clears Cloudflare's CDN cache for configured prefixes via the Cloudflare Cache API

Secrets required in the deploy environment:

- `KV_PURGE_SECRET` — shared secret authenticating the script-to-Worker purge request in step 1. The same value must also be set as a Worker secret via `wrangler secret put` so the Worker can validate it.
- `ZONE_CACHE_TOKEN` — Cloudflare API token scoped to `Zone:Cache Purge` on the website's zone, used by the cache purge in step 3.
- `ZONE_ID` — Cloudflare zone identifier for `axivo.com`, passed to the cache purge call.

### Key Bindings

Declared in `wrangler.jsonc`:

- `CONTENT_BUCKET` — R2 bucket containing content, metadata, and media
- `NEXT_INC_CACHE_KV` — KV namespace for OpenNext's incremental cache
- `ASSETS` — static assets from `.open-next/assets`, including the `BUILD_ID` file
- `IMAGES` — Cloudflare Images binding for media optimization
- `WORKER_SELF_REFERENCE` — self-service binding used internally by OpenNext

Runtime secrets (not in `wrangler.jsonc`, set via `wrangler secret put`):

- `KV_PURGE_SECRET` — shared secret for the internal purge endpoint

## Coding Standards

- JSDoc `@fileoverview` on every file, `@param`/`@returns` on all functions
- No empty lines inside functions
- Exports at the bottom of each file (except Next.js required inline exports like `metadata` and `dynamic`)
- Alphabetical ordering for imports, exports, and configuration arrays
- No hardcoded section names — use `source` from section variables
- No hardcoded domain or protocol — use `domain` from `@axivo/website/global`
- CSS Modules with `@reference "tailwindcss"` for Tailwind v4

### CSS Conventions

- Utility-first for color and styling — use Tailwind utilities inside `@apply` for any color in Tailwind's default palette (`text-black`, `bg-white`, `text-gray-600`, `bg-neutral-800`, `bg-blue-600`)
  - They compile to `var(--x-color-*)` underneath and read cleanly
- Nextra-supplied colors require arbitrary value syntax — Nextra defines its colors as CSS variables registered for the `x:`-prefixed utility namespace only
  - Affected variables include `--x-color-primary-50` through `--x-color-primary-800`, `--x-color-nextra-bg`, etc.
  - Without the `x:` prefix, Tailwind in this project doesn't recognize them — `bg-primary-100` and `bg-nextra-bg` are **not** valid utility classes
  - Use the arbitrary value form instead: `bg-[var(--x-color-primary-100)]`, `bg-[var(--x-color-nextra-bg)]`
- Raw `var(--x-color-*)` only when a utility cannot express it — allowed contexts
  - `color-mix(in oklab, var(--x-color-*) N%, transparent)` for opacity blending in `box-shadow`, backgrounds, borders
  - `linear-gradient()` / `radial-gradient()` color stops
  - `rgb(var(--nextra-bg))` / `rgb(var(--nextra-fg))` — Nextra exposes raw triplets, no utility wraps them
  - Assignments to third-party CSS variables (`--docsearch-*`, `--plyr-*`, `--callout-color`)
  - Properties without a Tailwind utility (e.g. arbitrary `[box-shadow:inset_...]` color stops)
- Dark mode via sibling rule, never `@apply dark:...` — Tailwind v4 + CSS Modules silently drops `dark:` inside `@apply`
  - Use a sibling `:global(.dark) .className { @apply ... }` rule instead
- One vocabulary per declaration block — don't mix `text-black` and `color: var(--x-color-black)` in the same rule
  - If `color-mix()` forces a raw var on one property, keep utilities for everything else they can express
- `x:`-prefixed inline classes are reserved for runtime DOM injection into Nextra's tree
  - The only sanctioned use is `PostPage.jsx`, where the scroll-spy `useEffect` injects `<li>` items into Nextra's TOC and must visually match the surrounding entries Nextra renders with `x:`-prefixed classes
  - Do not use `x:` classes for static styling — those belong in CSS modules

## Style

References for third-party component styling. CSS files stay clean — no inline comment blocks, no provenance notes. Look here instead.

### Algolia DocSearch

The search modal is themed by overriding DocSearch's CSS custom properties in `src/components/Search.module.css`. All variables and class names referenced there are documented at:

- **Styling overview:** https://docsearch.algolia.com/docs/styling/
- **API reference (props, `translations`, `placeholder`):** https://docsearch.algolia.com/docs/v3/api/
- **Canonical CSS variables file:** https://cdn.jsdelivr.net/npm/@docsearch/css@4/dist/_variables.css
- **Full stylesheet (for class names not exposed as variables):** https://cdn.jsdelivr.net/npm/@docsearch/css@4/dist/style.css

The `_variables.css` file is the source of truth for every `--docsearch-*` property. Read it before adding new overrides — many properties have non-obvious names (`--docsearch-soft-primary-color`, `--docsearch-hit-highlight-color`) that are easy to miss otherwise.

Properties not exposed as variables (input font-size, hit-source font-size, modal box-shadow, etc.) are styled via direct class overrides on `:global(.DocSearch-*)` selectors, with class names taken from `style.css`. The Algolia logo SVG hardcodes its own fill colors via inline `<style>` — override `.DocSearch-Logo svg .cls-1, .cls-2 { fill: currentColor }` and set `.DocSearch-Logo a { color: ... }` to theme it.

Theme switching follows the rest of the site: declare full palette in `:root`, override the deltas in `:global(.dark)`. Never rely on DocSearch's built-in `[data-theme="dark"]` palette — our site uses the `.dark` class convention, not `data-theme`.

Color pairs follow Nextra convention. The standard pairs are `gray-200 / neutral-800` for borders (matches Nextra's `nextra-border` utility) and `gray-100 / neutral-900` for raised gray panels (matches Nextra's footer). Stick to these pairs unless there's a specific reason to deviate — they keep theme-component additions visually coherent with the rest of the site.

Verify variable wiring before relying on it. Some DocSearch elements consume *different* variables than their names suggest. The kbd-keys at `.DocSearch-Commands-Key` use `--docsearch-background-color`, not `--docsearch-key-background` (which exists in some legacy docs but is not consumed by the v4 stylesheet). Always grep the published `style.css` for the property name to confirm it reaches the element you think.

## Issues

Active workarounds that compensate for upstream bugs. Each entry documents the symptom, the workaround, and the condition that lets the workaround be removed.

### `zod` pinned to `4.3.6` via `overrides`

- Symptom — building with `zod@4.4.x` fails because `nextra-theme-docs@4.6.1` declares `children` as a required field on `LayoutPropsSchema`, but Next.js strips `children` from the props before passing them to the schema's parser
  - Zod 4.4 introduced stricter validation that rejects this absence; Zod 4.3 was lenient about it
- Workaround — `package.json` pins `zod` to `4.3.6` via the `overrides` block
  - Forces every transitive dependency that reaches for `zod` to use the older permissive version, even when their own ranges allow `4.4.x`
- Removal condition — remove the override when upgrading to `nextra-theme-docs@4.6.2` or later, _if_ that release fixes the schema declaration (mark `children` optional or fall back to a non-throwing parse)
  - Renovate is configured to surface nextra patch updates via PR (`.github/renovate.json5`), so the `4.6.2` bump will arrive automatically
  - When the PR lands, test the build with the override removed before merging
