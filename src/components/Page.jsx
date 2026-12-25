/**
 * @fileoverview Page handler factory for content sources with post
 * collections.
 *
 * Produces Next.js page exports (generateMetadata, generateStaticParams,
 * Page) for a content source that combines Nextra-bundled MDX pages with
 * an R2-backed post collection. Claude and blog both use this factory,
 * each passing its own source and collection descriptors.
 *
 * Factory input:
 * - source: { path, title } — content source descriptor (e.g. claude or blog)
 * - collection: collection descriptor from Post.jsx, plus:
 *   - sectionPath: URL segment under the source that triggers collection
 *     routing (e.g. 'reflections' for claude, '' for blog where the
 *     collection is the source root)
 *   - tagsSectionTitle: heading shown above post cards on tag pages
 */

import { generateStaticParamsFor, importPage } from 'nextra/pages'
import { notFound, permanentRedirect } from 'next/navigation'
import GithubSlugger from 'github-slugger'
import remarkGfm from 'remark-gfm'
import { remarkMermaid } from '@theguild/remark-mermaid'
import remarkMdx from 'remark-mdx'
import remarkParse from 'remark-parse'
import { SafeMdxRenderer } from 'safe-mdx'
import { unified } from 'unified'
import { PostCard, Subnavbar, useMDXComponents as getMDXComponents } from '@axivo/website'
import { remarkMarkAndUnravel } from '@axivo/website/remark'
import { createDispatch } from './mdx/renderers/node'
import { createEntrySchema, JsonLd } from './JsonLd'
import { extractFootnotes } from './mdx/renderers/footnotes'
import { filterByDate, getMetadata, getPosts, getRelated, Posts, postsPageSize, renderIndexPage } from './Post'
import { PostRelated } from './PostRelated'

const components = getMDXComponents()
const listRobots = { follow: true, index: false }
const nextraStaticParams = generateStaticParamsFor('mdxPath')
const Wrapper = components.wrapper

/**
 * Builds the dynamic Open Graph image URL for a page metadata object.
 * Encodes the title and description as query parameters so the /og
 * route can render the social card without re-fetching content.
 *
 * @param {object} metadata - Page metadata with title and description
 * @returns {string} Relative URL pointing at the /og route
 */
function buildOgImageUrl(metadata) {
  const params = new URLSearchParams()
  if (metadata.title) {
    params.set('title', metadata.title)
  }
  if (metadata.description) {
    params.set('description', metadata.description)
  }
  return `/og?${params.toString()}`
}

/**
 * Builds the breadcrumb trail for a tag page under a source/collection.
 *
 * @param {object} source - Content source descriptor
 * @param {object} collection - Collection descriptor
 * @param {string} tag - Tag slug
 * @returns {object[]} Breadcrumb trail entries
 */
function buildTagBreadcrumb(source, collection, tag) {
  const hasSection = collection.sectionPath.length > 0
  const root = {
    name: hasSection ? collection.sectionPath : source.path,
    route: hasSection ? collection.routePath : `/${source.path}`,
    title: hasSection ? collection.sectionTitle : source.title,
    frontMatter: {}
  }
  const tagsRoute = hasSection ? `${collection.routePath}/tags` : `/${source.path}/tags`
  const tagRoute = hasSection ? `${collection.routePath}/tags/${tag}` : `/${source.path}/tags/${tag}`
  return [
    root,
    { name: 'tags', route: tagsRoute, title: 'Tags', frontMatter: {} },
    { name: tag, route: tagRoute, title: tag, frontMatter: {} }
  ]
}

/**
 * Decodes a tag segment of a route path. A malformed escape sequence is not
 * found.
 *
 * @param {string} segment - Tag segment as it appears in the path
 * @returns {string} Decoded tag
 */
function decodeTag(segment) {
  try {
    return decodeURIComponent(segment)
  } catch {
    notFound()
  }
}

/**
 * Returns the date segments of a route path under a collection. Strips
 * the section prefix when the collection has one.
 *
 * @param {string[]} path - Route path segments
 * @param {object} collection - Collection descriptor
 * @returns {string[]} Date-segment slice of the path
 */
function entryDateSegments(path, collection) {
  return collection.sectionPath.length > 0 ? path.slice(1) : path
}

/**
 * Extracts table of contents from an MDAST tree. Builds Nextra-compatible
 * TOC entries (depth 2-6) with slugged IDs and annotates heading nodes
 * with id properties for anchor link support.
 *
 * @param {object} mdast - MDAST root node
 * @returns {object[]} Array of { depth, value, id } heading entries
 */
function extractToc(mdast) {
  const slugger = new GithubSlugger()
  const headings = []
  for (const node of mdast.children) {
    if (node.type === 'heading' && node.depth >= 2 && node.depth <= 6) {
      const value = node.children.map(c => c.value || '').join('')
      const id = slugger.slug(value)
      node.data = { ...node.data, hProperties: { ...node.data?.hProperties, id } }
      headings.push({ depth: node.depth, value, id })
    }
  }
  return headings
}

/**
 * Fetches MDX content and metadata from R2 bucket. A storage error is thrown,
 * so the request answers 5xx instead of not found.
 *
 * @param {string} key - R2 object key
 * @returns {Promise<{ content: string, metadata: object } | null>} Null when the object does not exist
 */
async function fetchR2Object(key) {
  const { getCloudflareContext } = await import('@opennextjs/cloudflare')
  const { env } = await getCloudflareContext({ async: true })
  const object = await env.CONTENT_BUCKET.get(key)
  if (!object) {
    console.warn(`R2 fetch returned null for key: ${key}`)
    return null
  }
  const content = await object.text()
  const metadata = { ...object.customMetadata }
  if (metadata.description) {
    metadata.description = decodeURIComponent(metadata.description)
  }
  if (metadata.tags) {
    try {
      metadata.tags = JSON.parse(metadata.tags)
    } catch {
      console.warn('Failed to parse tags metadata')
    }
  }
  return { content, metadata }
}

/**
 * Tests whether a route path resolves to an individual entry under a
 * collection (year/month/day/slug shape).
 *
 * @param {string[]} path - Route path segments
 * @param {object} collection - Collection descriptor
 * @returns {boolean}
 */
function isEntry(path, collection) {
  if (!collection) {
    return false
  }
  if (collection.sectionPath.length > 0) {
    return path[0] === collection.sectionPath && path.length === 5 && /^\d{4}$/.test(path[1])
  }
  return path.length === 4 && /^\d{4}$/.test(path[0])
}

/**
 * Tests whether a route path resolves to a date-based index page (year,
 * year/month, or year/month/day) under a collection.
 *
 * @param {string[]} path - Route path segments
 * @param {object} collection - Collection descriptor
 * @returns {boolean}
 */
function isIndex(path, collection) {
  if (!collection) {
    return false
  }
  if (collection.sectionPath.length > 0 && path[0] !== collection.sectionPath) {
    return false
  }
  return /^\d{4}(\/\d{2}){0,2}$/.test(entryDateSegments(path, collection).join('/'))
}

/**
 * Tests whether a route path resolves to a tag page under a collection.
 *
 * @param {string[]} path - Route path segments
 * @param {object} collection - Collection descriptor
 * @returns {boolean}
 */
function isTagPage(path, collection) {
  if (!collection) {
    return false
  }
  if (collection.sectionPath.length > 0) {
    return path.length === 3 && path[0] === collection.sectionPath && path[1] === 'tags'
  }
  return path.length === 2 && path[0] === 'tags'
}

/**
 * Parses MDX content into an AST for safe rendering.
 *
 * @param {string} mdx - Raw MDX content
 * @returns {object} MDAST root node
 */
function parseMdx(mdx) {
  const processor = unified()
    .use(remarkParse)
    .use(remarkMdx)
    .use(remarkMarkAndUnravel)
    .use(remarkGfm)
    .use(remarkMermaid)
  return processor.runSync(processor.parse(mdx))
}

/**
 * Redirects an old entry address without its day (year/month/slug) to the
 * entry of that month with the same slug. Does nothing for any other path,
 * or when no entry matches.
 *
 * @param {string[]} path - Route path segments
 * @param {object} collection - Collection descriptor
 * @returns {Promise<void>}
 */
async function redirectOldEntry(path, collection) {
  if (!collection || (collection.sectionPath.length > 0 && path[0] !== collection.sectionPath)) {
    return
  }
  const segments = entryDateSegments(path, collection)
  if (segments.length !== 3 || !/^\d{4}\/\d{2}$/.test(`${segments[0]}/${segments[1]}`) || /^\d+$/.test(segments[2])) {
    return
  }
  const [year, month, slug] = segments
  const entries = filterByDate(await getPosts(collection), `${year}/${month}`)
  const entry = entries.find(item => item.route.split('/').pop() === slug)
  if (entry) {
    permanentRedirect(entry.route)
  }
}

/**
 * Renders the React tree for a Nextra-bundled MDX page under a source.
 * Handles the splash template, the collection-root posts injection into
 * the TOC, and the default wrapped layout.
 *
 * @param {object} props - Next.js page props
 * @param {string[]} path - Route path segments
 * @param {object} source - Content source descriptor
 * @param {object} collection - Collection descriptor
 * @returns {Promise<import('react').ReactNode>}
 */
async function renderBundledPage(props, path, source, collection) {
  const params = await props.params
  const importPath = source.path ? [source.path, ...path] : path
  const pageModule = await importPage(importPath)
  const {
    default: MDXContent,
    toc: originalToc,
    metadata,
    sourceCode
  } = pageModule
  const toc = [...originalToc]
  if (collection) {
    const hasSection = collection.sectionPath.length > 0
    const atCollectionRoot = hasSection
      ? path.length === 1 && path[0] === collection.sectionPath
      : path.length === 0
    const postsSectionId = pageModule.postsSectionId
    if (atCollectionRoot && postsSectionId) {
      const entries = await getPosts(collection)
      const limit = pageModule.postsPageSize || postsPageSize
      const latestToc = entries.slice(0, limit).map(entry => ({
        depth: 3,
        id: entry.route.split('/').pop(),
        value: entry.frontMatter.title
      }))
      const insertIndex = toc.findIndex(item => item.id === postsSectionId)
      if (insertIndex !== -1) {
        toc.splice(insertIndex + 1, 0, ...latestToc)
      }
    }
  }
  if (metadata.template === 'splash') {
    return (
      <div className="splash">
        <MDXContent {...props} params={params} />
      </div>
    )
  }
  return (
    <Wrapper metadata={metadata} sourceCode={sourceCode} toc={toc}>
      <MDXContent {...props} params={params} />
    </Wrapper>
  )
}

/**
 * Renders the React tree for a date-based index page (year, year/month,
 * or year/month/day) under a collection. A date without entries is not found.
 *
 * @param {string[]} path - Route path segments
 * @param {object} collection - Collection descriptor
 * @returns {Promise<import('react').ReactNode>}
 */
async function renderDateIndexPage(path, collection) {
  const date = entryDateSegments(path, collection).join('/')
  if (!filterByDate(await getPosts(collection), date).length) {
    notFound()
  }
  const { content, metadata, toc } = await renderIndexPage(collection, date)
  return (
    <Wrapper metadata={metadata} toc={toc}>
      {content}
    </Wrapper>
  )
}

/**
 * Renders the React tree for an entry page (individual reflection or blog
 * post). Returns null when the entry isn't found in R2.
 *
 * @param {string[]} path - Route path segments
 * @param {object} collection - Collection descriptor
 * @returns {Promise<import('react').ReactNode|null>}
 */
async function renderEntryPage(path, collection) {
  const key = `${collection.contentPrefix}${entryDateSegments(path, collection).join('/')}.mdx`
  const result = await fetchR2Object(key)
  if (!result) {
    return null
  }
  const mdast = parseMdx(result.content)
  extractFootnotes(mdast)
  const r2Toc = extractToc(mdast)
  const objects = await getMetadata(collection)
  const record = objects.find(obj => obj.key === key)
  const dispatch = createDispatch({
    blocks: record?.features?.syntax?.blocks,
    inline: record?.features?.syntax?.inline
  })
  const entryPath = entryDateSegments(path, collection)
  const entries = await getPosts(collection)
  const currentEntry = entries.find(entry => entry.route === `${collection.routePath}/${entryPath.join('/')}`)
  const related = currentEntry ? getRelated(currentEntry, entries) : []
  return (
    <>
      <JsonLd data={createEntrySchema({ collection, metadata: result.metadata, path: entryPath })} />
      <Wrapper metadata={result.metadata} toc={r2Toc}>
        <SafeMdxRenderer components={components} mdast={mdast} renderNode={dispatch} />
        <PostRelated entries={related} title={collection.relatedTitle} />
      </Wrapper>
    </>
  )
}

/**
 * Creates Next.js page handlers (generateMetadata, generateStaticParams,
 * Page) for a content source. The collection descriptor is optional —
 * sections that ship only bundled MDX (no R2-backed post collection)
 * pass `{ source }` and the entry, index, and tag-page branches are
 * skipped. The source descriptor's `path` may also be empty for the
 * root home, in which case bundled imports are not prefixed and the
 * factory honors the optional `sections` array to exclude paths that
 * other route handlers claim (e.g. `/blog/*`, `/claude/*`).
 *
 * @param {object} config
 * @param {object} config.source - Content source descriptor with path and title
 * @param {object} [config.collection] - Optional collection descriptor with sectionPath
 * @param {string[]} [config.sections] - Optional list of section paths the home should not claim
 * @returns {{ generateMetadata: Function, generateStaticParams: Function, Page: Function }}
 */
function renderPage({ source, collection, sections }) {
  return {
    generateMetadata: props => resolveMetadata(props, source, collection),
    generateStaticParams: () => resolveStaticParams(source, collection, sections),
    Page: props => resolvePage(props, source, collection)
  }
}

/**
 * Renders the React tree for a tag page under a collection. A tag without
 * entries is not found.
 *
 * @param {string} tag - Tag slug
 * @param {object} source - Content source descriptor
 * @param {object} collection - Collection descriptor
 * @returns {Promise<import('react').ReactNode>}
 */
async function renderTagPage(tag, source, collection) {
  const entries = await getPosts(collection)
  const filtered = entries.filter(entry =>
    entry.frontMatter.tags?.includes(tag)
  )
  if (!filtered.length) {
    notFound()
  }
  const toc = [
    { depth: 2, id: collection.sectionId, value: collection.sectionTitle },
    ...filtered.slice(0, postsPageSize).map(entry => ({
      depth: 3,
      id: entry.route.split('/').pop(),
      value: entry.frontMatter.title
    }))
  ]
  return (
    <>
      <Subnavbar activePath={buildTagBreadcrumb(source, collection, tag)} />
      <Wrapper metadata={{ title: tag }} toc={toc}>
        <components.h1>{tag}</components.h1>
        <Posts collection={collection} entries={filtered}>
          <components.h2 id={collection.sectionId}>{collection.tagsSectionTitle}</components.h2>
        </Posts>
      </Wrapper>
    </>
  )
}

/**
 * Resolves the page metadata for a request route under a source/collection.
 * Routes through the entry, index, tag, and bundled-page branches in turn.
 * Each branch attaches a dynamic Open Graph image URL referencing the
 * page's title and description. Date and tag lists repeat the text of their
 * entries, so they are marked `noindex`, and an empty one is not found.
 *
 * @param {object} props - Next.js page props
 * @param {object} source - Content source descriptor
 * @param {object} collection - Collection descriptor
 * @returns {Promise<object>}
 */
async function resolveMetadata(props, source, collection) {
  const params = await props.params
  const path = params.mdxPath || []
  await redirectOldEntry(path, collection)
  if (isEntry(path, collection)) {
    const key = `${collection.contentPrefix}${entryDateSegments(path, collection).join('/')}.mdx`
    const result = await fetchR2Object(key)
    if (result) {
      const metadata = {
        description: result.metadata.description,
        title: result.metadata.title
      }
      const image = buildOgImageUrl(metadata)
      return { ...metadata, description: stripMarkdown(metadata.description), openGraph: { images: [image] } }
    }
  }
  if (isIndex(path, collection)) {
    const date = entryDateSegments(path, collection).join('/')
    if (!filterByDate(await getPosts(collection), date).length) {
      notFound()
    }
    const { metadata } = await renderIndexPage(collection, date)
    const image = buildOgImageUrl(metadata)
    return { ...metadata, description: stripMarkdown(metadata.description), openGraph: { images: [image] }, robots: listRobots }
  }
  if (isTagPage(path, collection)) {
    const hasSection = collection.sectionPath.length > 0
    const metadata = {
      title: decodeTag(hasSection ? path[2] : path[1])
    }
    const entries = await getPosts(collection)
    if (!entries.some(entry => entry.frontMatter.tags?.includes(metadata.title))) {
      notFound()
    }
    return { ...metadata, openGraph: { images: [buildOgImageUrl(metadata)] }, robots: listRobots }
  }
  const importPath = source.path ? [source.path, ...path] : path
  const { metadata } = await importPage(importPath)
  const result = { ...metadata }
  if (result.seoTitle) {
    result.title = result.seoTitle
  }
  if (!result.description) {
    result.description = `${result.title} — ${source.title}`
  }
  const image = buildOgImageUrl(result)
  return { ...result, description: stripMarkdown(result.description), openGraph: { images: [image] } }
}

/**
 * Resolves the rendered page tree for a request route under a
 * source/collection. Routes through the entry, index, tag, and bundled
 * page branches in turn.
 *
 * @param {object} props - Next.js page props
 * @param {object} source - Content source descriptor
 * @param {object} collection - Collection descriptor
 * @returns {Promise<import('react').ReactNode>}
 */
async function resolvePage(props, source, collection) {
  const params = await props.params
  const path = params.mdxPath || []
  await redirectOldEntry(path, collection)
  if (isEntry(path, collection)) {
    const tree = await renderEntryPage(path, collection)
    if (tree) {
      return tree
    }
  }
  if (isIndex(path, collection)) {
    return renderDateIndexPage(path, collection)
  }
  if (isTagPage(path, collection)) {
    const hasSection = collection.sectionPath.length > 0
    const tag = decodeTag(hasSection ? path[2] : path[1])
    return renderTagPage(tag, source, collection)
  }
  return renderBundledPage(props, path, source, collection)
}

/**
 * Resolves the static params (prerender targets) for a source/collection.
 * Combines Nextra's discovered MDX paths under the source with the
 * R2-derived date index paths.
 *
 * @param {object} source - Content source descriptor
 * @param {object} collection - Collection descriptor
 * @returns {Promise<object[]>}
 */
async function resolveStaticParams(source, collection, sections) {
  const params = await nextraStaticParams()
  const sectionParams = source.path
    ? params
      .filter(p => p.mdxPath?.[0] === source.path)
      .map(p => ({ mdxPath: p.mdxPath.slice(1) }))
      .filter(p => p.mdxPath[p.mdxPath.length - 1] !== 'tags')
    : [
      { mdxPath: [] },
      ...params.filter(p => !sections?.includes(p.mdxPath?.[0]))
    ]
  if (!collection) {
    return sectionParams
  }
  const response = await fetch(collection.metadataEndpoint)
  const { objects } = await response.json()
  const indexDirs = new Set()
  for (const obj of objects.filter(obj => obj.template === collection.template)) {
    const [year, month, day] = obj.key
      .replace(collection.contentPrefix, '')
      .replace('.mdx', '')
      .split('/')
    indexDirs.add(`${year}`)
    indexDirs.add(`${year}/${month}`)
    indexDirs.add(`${year}/${month}/${day}`)
  }
  const hasSection = collection.sectionPath.length > 0
  const indexParams = [...indexDirs].map(dir => ({
    mdxPath: hasSection ? [collection.sectionPath, ...dir.split('/')] : dir.split('/')
  }))
  return [...sectionParams, ...indexParams]
}

/**
 * Strips markdown delimiters (`` ` ``, `**`, `_`) from a description
 * while preserving the inner text. Used when emitting plain-text meta
 * tags (`description`, `og:description`, `twitter:description`) so
 * social platforms that don't render markdown show clean prose. The
 * OG image URL still receives the original markdown-flavored text so
 * Satori can parse it into styled spans.
 *
 * @param {string} text - Description with possible markdown delimiters
 * @returns {string} Description with delimiters removed
 */
function stripMarkdown(text) {
  if (!text) {
    return text
  }
  return text
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
}

export { renderPage, stripMarkdown }
