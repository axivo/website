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

```
.
├── astro.config.mjs                        Astro configuration, Markdown plugins, BUILD_ID, local HTTPS
├── cloudflare.config.ts                    Worker name, entry point and bindings (R2, KV, assets)
├── package.json                            npm scripts (build, check, deploy, manifests, preview, purge, test)
├── test/                                   Tests run by `npm test`, in folders that mirror the source
├── tsconfig.json                           TypeScript settings and the `@/` alias
├── public/
│   ├── _headers                            Cache rules of static files
│   └── _redirects                          Moved addresses
├── scripts/
│   ├── log.js                              Copies what the preview prints into a log file
│   ├── manifests.js                        Writes the metadata manifests to the real bucket
│   ├── parity.js                           Compares two deployments of the site, address by address
│   ├── preview.js                          Preview script for local LAN-accessible HTTPS server
│   ├── purge.js                            Purges the site's pages after a deploy, so year long pages of the previous build are not served
│   └── seed.js                             Loads a folder of entries into the local R2 bucket, run by hand
└── src/
    ├── assets/fonts/                       Fonts of the site and the social card
    ├── assets/icons/                       Every icon, one SVG file each; `Icon.astro` finds them by name
    ├── content.config.js                   Collections of the pages built ahead of time
    ├── env.d.ts                            Declarations for imports that ship no types
    ├── types.d.ts                          Shapes of the data passed between pages, components and libraries
    ├── content/                            MDX content: claude/, k3s-cluster/, pages/ (collection front pages)
    ├── middleware.js                       Applies the site's header policy to server answers
    ├── worker.js                           Worker entry: the Astro handler behind the page caches
    ├── components/
    │   ├── Breadcrumbs.astro               Bar below the navbar with the page path and the Explore menu
    │   ├── CodeTools.astro                 Copy and word wrap buttons on code blocks
    │   ├── Description.astro               An entry description with its Markdown drawn
    │   ├── Diagrams.astro                  Draws the Mermaid blocks of a page
    │   ├── DocsPage.astro                  A content entry rendered with its section's sidebar and path
    │   ├── DrawerTree.astro                Expandable tree of the phone menu: a section's tabs inside a section, the whole site elsewhere
    │   ├── EntryNode.astro                 Renders one node of an R2 entry with the components the site's own pages use
    │   ├── Footer.astro                    Site footer with the theme switch, copyright and trademark notice
    │   ├── Heading.astro                   Section heading with a permalink
    │   ├── Icon.astro                      Inline SVG icon by name
    │   ├── LandingCard.astro               Feature card for landing pages
    │   ├── LandingHero.astro               Landing page banner
    │   ├── Meta.astro                      Date, time and author line of an entry
    │   ├── Navbar.astro                    Sticky top bar with the logo, the menus and the project link
    │   ├── Pager.astro                     Links to the pages before and after this one, in sidebar order
    │   ├── PostCard.astro                  One entry in a list
    │   ├── PostList.astro                  Entry cards with a count and, past one page, paging
    │   ├── PostRoute.astro                 Every page of a dated collection: front, date index, entry, tag index and tag
    │   ├── RelatedPosts.astro              Cards of related entries below an entry
    │   ├── Search.astro                    Algolia DocSearch, scoped to the current section
    │   ├── Sidebar.astro                   Section sidebar
    │   ├── ThemeSwitch.astro               Light, dark or system theme selector
    │   ├── code-theme.js                   Code colors of both themes
    │   ├── menu.js                         Looks of the drop down menus
    │   └── mdx/
    │       ├── Bleed.astro                 Block wider than the text around it
    │       ├── Button.astro                Button on its own line
    │       ├── Callout.astro               Quote and alert boxes with an optional attribution
    │       ├── CardGrid.astro              Two column grid of feature cards inside a page
    │       ├── Cards.astro                 Grid of linked cards
    │       ├── Collapse.astro              Content shown only when open
    │       ├── FeatureCard.astro           Linked card inside a content page
    │       ├── File.astro                  One file of a file tree
    │       ├── FileTree.astro              File tree frame
    │       ├── Folder.astro                One folder or file of a file tree
    │       ├── Glyph.astro                 Icon inside a content heading
    │       ├── H2.astro                    Level two content heading with a permalink
    │       ├── H3.astro                    Level three content heading with a permalink
    │       ├── H4.astro                    Level four content heading with a permalink
    │       ├── Hero.astro                  Text beside a theme-aware image, inside a content page
    │       ├── Image.astro                 Theme-aware image with an optional card frame
    │       ├── LinkCard.astro              One linked card of a grid
    │       ├── Steps.astro                 Headings shown as numbered or bulleted steps
    │       ├── Tab.astro                   One panel of a tab group
    │       ├── Tabs.astro                  Tab group
    │       ├── Var.astro                   Inline variable shown as code, link or both
    │       ├── Video.astro                 Video, audio, YouTube or Vimeo player
    │       └── index.js                    Components available to every MDX page
    ├── config/
    │   ├── claude.js                       Variables of the Claude section
    │   ├── cluster.js                      Variables of the K3s Cluster section
    │   ├── collections.js                  The dated collections and the sections that hold them
    │   ├── global.js                       Global configuration variables
    │   ├── menu.js                         Navbar entries shared by every section
    │   ├── pages.js                        Landing pages that are not content entries
    │   └── site.js                         Site identity shared by the layout and its components
    ├── layouts/
    │   ├── Base.astro                      HTML shell shared by every section
    │   └── Docs.astro                      Documentation page: sidebar, content and table of contents
    ├── lib/
    │   ├── build/                          Code Node runs: the build, the scripts and the preview
    │   │   ├── bucket.js                   Access to the simulated R2 bucket from Node
    │   │   ├── git.js                      Last commit date of each content file, read at build time
    │   │   ├── highlight.js                Highlights the code of an entry when its list is written, so the Worker never loads Shiki
    │   │   ├── local.js                    Local access over HTTPS on the LAN
    │   │   ├── manifest.js                 The entry lists `/metadata` answers from
    │   │   ├── mirror.js                   Copies the entries and manifests of one bucket into another
    │   │   └── remote.js                   Read access to the real R2 bucket through its S3 API
    │   ├── content/                        Dated entries: reading, parsing and ordering them
    │   │   ├── entries.js                  Dated entries as the Worker reads them: the list from its manifest in R2, and one body at a time
    │   │   ├── jsx.js                      Reads the components written in an R2 entry
    │   │   ├── markdown.js                 Turns the Markdown of an R2 entry into a syntax tree, with the plugins the site's own pages compile with
    │   │   ├── nodes.js                    Finds and replaces the parts of an entry's syntax tree
    │   │   └── posts.js                    Dated entries: order, dates, tags, related picks and routes
    │   ├── worker/                         Code that answers requests: caches, headers and site documents
    │   │   ├── cache.js                    Page caches of the Worker: this location's cache, then KV, then a render
    │   │   ├── card.js                     Layout of the social card drawn by the /og route
    │   │   ├── policy.js                   Headers of server answers: cache by status, and no indexing away from the production host
    │   │   ├── routes.js                   Every page the site lists for crawlers, with its title, description and last change
    │   │   ├── schema.js                   Schema.org data for the home page and dated entries
    │   │   └── sitemap.js                  Sitemap documents
    │   ├── text.js                         Plain text for tags and lists that don't draw markdown
    │   └── tree.js                         Builds the sidebar tree of a section from its entries
    ├── pages/
    │   ├── 404.astro                       Page of an unknown address
    │   ├── index.astro                     Home page
    │   ├── llms.txt.js                     The llms.txt index for AI readers
    │   ├── metadata.js                     R2 metadata API endpoint
    │   ├── og.js                           Social card image of a page, from its title and description
    │   ├── sitemap.xml.js                  Sitemap of the whole site
    │   ├── blog/
    │   │   └── [...path].astro             Pages of the blog, rendered when asked for
    │   ├── claude/
    │   │   ├── [...slug].astro             Documentation pages of the Claude section
    │   │   ├── index.astro                 Landing page of the Claude section
    │   │   ├── sitemap.xml.js              Sitemap of the Claude section
    │   │   └── reflections/
    │   │       └── [...path].astro         Pages of the reflections, rendered when asked for
    │   └── k3s-cluster/
    │       ├── [...slug].astro             Documentation pages of the K3s Cluster section
    │       └── index.astro                 Landing page of the K3s Cluster section
    ├── plugins/
    │   ├── alerts.js                       Remark plugin for GitHub style alerts in blockquotes
    │   ├── code.js                         Inline code that carries a language hint
    │   ├── hint.js                         The language hint that ends inline code
    │   ├── media.js                        Serves the media of R2 entries from the CDN, and opens links that leave the site in a new tab
    │   ├── mermaid.js                      Remark plugin that hands Mermaid blocks to the browser
    │   ├── own.js                          Tells the content of this repository from R2 entries
    │   ├── quotes.js                       Curly quotes for the pages of this repository
    │   └── safe.js                         Keeps code out of entries that come from R2
    └── styles/
        ├── globals.css                     Tailwind entry, theme, fonts and page styles
        └── search.css                      DocSearch colors and frame, following the site theme
```

### Scripts

- `npm run deploy` — three steps, each stopping the next when it fails
  - `manifests.js --write` writes the metadata manifests to the live bucket
  - `cf deploy --prebuilt` ships the built Worker
  - `purge.js` purges the site's host from the zone cache; a failed purge fails the build, after the deploy happened
- `npm run format` — Prettier on the whole repository, run it before committing files outside `src/`, `scripts/` and `test/`
- `npm run manifests` — dry run, saved under `.r2/dry-run/`. `--write` writes them
- `npm run parity -- <reference> <candidate>` — compares status, redirect and cache header of every sitemap address; `--shapes` compares icons, `--styles` computed styles (needs `playwright-core` and a Chromium, its path in `CHROMIUM_PATH` when not the default one)
  - `<site> --save <file>` keeps a snapshot, `<site> --against <file>` compares with it, to guard icons and styles in later releases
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

`src/components/` — structural and navigational pieces that frame the site, not used from inside MDX:

- `PostRoute.astro` — every page of a dated collection, and the latest entries in the TOC of front pages (`sectionId` in `src/config/collections.js` must match the heading slug, leading dash included)
- `Navbar`, `Sidebar`, `DrawerTree` (phone menu), `Breadcrumbs`, `Pager`, `Footer`, `ThemeSwitch`, `Search`
- `PostList`, `PostCard`, `Meta` — entry listings
- `CodeTools`, `Diagrams` — copy and wrap buttons, Mermaid drawn in the browser

`src/components/mdx/` — components authored from inside MDX. `index.js` is the **convergence point for both render paths**, so overriding once applies everywhere:

- Content — `Bleed`, `Button`, `Callout`, `CardGrid`, `FeatureCard`, `Cards` (`Cards.Card`), `Collapse`, `FileTree` (`File`, `Folder`), `Hero`, `Icon`, `Image`, `Steps`, `Tabs` (`Tabs.Tab`), `Var`, `Video`
- Overrides — `h2`, `h3` and `h4` add permalinks

Icons are SVG files in `src/assets/icons/`, named as `Icon` asks for them.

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

The `npm run preview` command runs `scripts/preview.js`, which produces a local dev server reachable at `https://preview.axivo.com:8788` with a browser-trusted Let's Encrypt certificate. Two paths depending on whether Cloudflare credentials are present:

1. Credentials present (`ZONE_DNS_TOKEN` and `ZONE_ID` set in `.dev.vars`)
   1. Cert lifecycle — checks `./certs/` for a cached cert
      - Reuses if validity is more than 30 days out and the issuer matches the configured `cloudflare.zone.acme.environment` (`staging` or `production`)
      - Otherwise issues a fresh cert via ACME using the [`acme-client`](https://www.npmjs.com/package/acme-client) library against Let's Encrypt directly
   2. DNS-01 challenge — uses the Cloudflare API to write the challenge TXT record at `_acme-challenge.preview.axivo.com`
      - Waits 10 seconds for Cloudflare's authoritative NS to publish (matching certbot's default `propagation_seconds`)
      - Tells Let's Encrypt the challenge is ready, and deletes the TXT record after validation
   3. Account keys — namespaced per environment (`certs/account.staging.key`, `certs/account.production.key`) so flipping `cloudflare.zone.acme.environment` between staging and production never crosses accounts
   4. Server — builds the site, then serves it with Vite's preview server and the Cloudflare plugin, bound to the Mac's LAN IP, without CORS headers
      - The `preview.axivo.com` A record points at the LAN IP, so Safari resolves the hostname → connects to the LAN IP → SNI matches the cert → green padlock
2. Credentials missing — logs a notice and runs the preview server in plain HTTP on the LAN IP
   - Useful for fresh clones that haven't set up the Cloudflare token yet

The bucket is simulated locally. With `CONTENT_SOURCE=remote` the preview first copies the real entries into it, reading only; without it, the bucket keeps what is already there, and `node scripts/seed.js <folder>` adds entries by hand. Either way the preview writes the manifests into the simulated bucket before building.

Secrets required in `.dev.vars` for the HTTPS path:

- `ZONE_DNS_TOKEN` — Cloudflare API token scoped to `Zone:DNS:Edit` on the website's zone, used to manage the ACME challenge TXT record. Independent from the deploy-time `ZONE_CACHE_TOKEN` so dev and prod credentials rotate separately.
- `ZONE_ID` — Cloudflare zone identifier for `axivo.com`, passed to every DNS API call.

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
- No hardcoded domain or protocol — use `domain` from `src/config/global.js`
- Tailwind v4 utilities in markup, shared styles in `src/styles/`
- Use `npm update` to stay on the latest releases
- Versions in `package.json` keep the patch at zero (`^4.8.0`), so a patch release never edits the file. `npm install` writes the full version, so set the patch back after it

### Write for a Peer Reading It First

- Astro and Tailwind defaults first
- Add code only for what a visitor sees or uses
- A comment says why, never that another site did it that way
- One place per rule
- A visible change is proven by `npm run parity` or a measurement, not by eye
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

### Root `.gitignore` ignores `*.txt`

- Workaround — `public/robots.txt` has its own exception
