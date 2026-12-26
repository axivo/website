/**
 * @fileoverview Compares the site with a reference, address by address. The
 * reference is another deployment, or a snapshot saved from one. Checks status,
 * redirect target and cache header of every address in the sitemap. With
 * `--shapes` it also compares the SVG shapes of every page, and with
 * `--styles` computed styles of a few probes in a headless browser, when
 * `playwright-core` is installed. Shapes and styles only compare two builds of
 * the same design.
 *
 * Usage:
 *   node scripts/parity.js <reference> <candidate> [--limit N] [--shapes] [--styles]
 *   node scripts/parity.js <candidate> --save <file> [--limit N] [--shapes] [--styles]
 *   node scripts/parity.js <candidate> --against <file>
 *
 * A snapshot holds only the addresses of its day: save again after adding pages.
 * It also remembers the options it was saved with. Exits with 1 when a
 * difference is found.
 */

import { readFile, writeFile } from 'node:fs/promises'

const concurrency = 8
const probes = [
  {
    name: 'pager link',
    props: ['color', 'textDecorationLine'],
    selector: '.pager a'
  },
  {
    name: 'current menu item',
    props: ['fontWeight'],
    selector: 'aside a[aria-current]'
  },
  { name: 'page title', props: ['fontSize', 'fontWeight'], selector: 'h1' },
  {
    name: 'body text',
    props: ['fontFamily', 'lineHeight'],
    selector: 'article p, main p'
  }
]
const stylePaths = [
  '/claude/wiki/components/memory',
  '/claude/reflections',
  '/k3s-cluster/wiki'
]

/**
 * Reads the addresses of a sitemap.
 *
 * @param {string} base - Site origin
 * @param {number} limit - Most addresses returned, zero for all
 * @returns {Promise<string[]>} Paths, sorted
 */
async function getPaths(base, limit) {
  const response = await fetch(`${base}/sitemap.xml`)
  const text = await response.text()
  const paths = [...text.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(([, loc]) => new URL(loc).pathname)
    .sort()
  return limit > 0
    ? paths.filter((_, index) => index % Math.ceil(paths.length / limit) === 0)
    : paths
}

/**
 * Lists the SVG shapes of a page, each as view box, fill and path data.
 *
 * @param {string} html - Page source
 * @returns {string[]} Shapes, sorted
 */
function getShapes(html) {
  return [...html.matchAll(/<svg\b([^>]*)>([\s\S]*?)<\/svg>/g)]
    .map(([, attributes, body]) => {
      const viewBox = /viewBox="([^"]*)"/.exec(attributes)?.[1]
      const fill = /\bfill="([^"]*)"/.exec(attributes)?.[1]
      const paths = [...body.matchAll(/\sd="([^"]*)"/g)].map(([, d]) => d)
      return `${viewBox} ~ ${fill} ~ ${paths.join('|')}`
    })
    .sort()
}

/**
 * Answers one address without following redirects.
 *
 * @param {string} base - Site origin
 * @param {string} path - Address
 * @param {boolean} shapes - Whether SVG shapes are read
 * @returns {Promise<object>} Status, redirect target, cache header and shapes
 */
async function inspect(base, path, shapes) {
  const response = await fetch(`${base}${path}`, { redirect: 'manual' })
  const location = response.headers.get('location')
  const type = response.headers.get('content-type') ?? ''
  return {
    cache: response.headers.get('cache-control')?.replace(/^public,\s*/, ''),
    location: location && new URL(location, base).pathname,
    shapes:
      shapes && type.includes('text/html') && response.status === 200
        ? getShapes(await response.text())
        : [],
    status: response.status
  }
}

/**
 * Reads the computed styles of the probes on a few pages. Skips with a notice
 * when `playwright-core` or a browser is not available.
 *
 * @param {string} base - Site origin
 * @returns {Promise<object>} Styles of the probes by address, empty when skipped
 */
async function readStyles(base) {
  let chromium
  try {
    ;({ chromium } = await import('playwright-core'))
  } catch {
    console.info('Styles skipped: playwright-core is not installed')
    return {}
  }
  let browser
  try {
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH
    })
  } catch {
    console.info('Styles skipped: no browser, set CHROMIUM_PATH to one')
    return {}
  }
  const styles = {}
  for (const path of stylePaths) {
    const page = await browser.newPage({
      viewport: { height: 900, width: 1280 }
    })
    await page.goto(`${base}${path}`, { waitUntil: 'load' })
    styles[path] = await page.evaluate(
      (list) =>
        list.map(({ props, selector }) => {
          const element = document.querySelector(selector)
          return element
            ? props.map((prop) => getComputedStyle(element)[prop]).join(' ')
            : 'missing'
        }),
      probes
    )
    await page.close()
  }
  await browser.close()
  return styles
}

/**
 * Reads what the comparison needs from a site.
 *
 * @param {string} base - Site origin
 * @param {string[]} paths - Addresses
 * @param {object} options - Whether shapes and styles are read
 * @returns {Promise<object>} Answers by address, and styles
 */
async function collect(base, paths, { shapes, styles }) {
  const pages = {}
  let next = 0
  const worker = async () => {
    while (next < paths.length) {
      const path = paths[next++]
      pages[path] = await inspect(base, path, shapes)
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker))
  return { pages, styles: styles ? await readStyles(base) : {} }
}

/**
 * Describes what differs between two answers of one address.
 *
 * @param {object} reference - Answer of the reference
 * @param {object} candidate - Answer of the candidate
 * @param {boolean} shapes - Whether SVG shapes are compared
 * @returns {string[]} One line per difference
 */
function compare(reference, candidate, shapes) {
  const found = []
  for (const key of ['status', 'location', 'cache']) {
    if (reference[key] !== candidate[key]) {
      found.push(`${key}: ${reference[key]} -> ${candidate[key]}`)
    }
  }
  if (!shapes) {
    return found
  }
  const counts = (list) =>
    list.reduce(
      (map, shape) => map.set(shape, (map.get(shape) ?? 0) + 1),
      new Map()
    )
  const before = counts(reference.shapes)
  const after = counts(candidate.shapes)
  const lost = [...before].filter(
    ([shape, count]) => (after.get(shape) ?? 0) < count
  )
  const added = [...after].filter(
    ([shape, count]) => (before.get(shape) ?? 0) < count
  )
  if (lost.length) {
    found.push(
      `${lost.length} SVG shape(s) only in the reference, first: ${lost[0][0].slice(0, 80)}`
    )
  }
  if (added.length) {
    found.push(
      `${added.length} SVG shape(s) only in the candidate, first: ${added[0][0].slice(0, 80)}`
    )
  }
  return found
}

/**
 * Describes what differs between the styles of two sites.
 *
 * @param {object} reference - Styles of the reference by address
 * @param {object} candidate - Styles of the candidate by address
 * @returns {string[]} One line per difference
 */
function compareStyles(reference, candidate) {
  const found = []
  for (const [path, before] of Object.entries(reference)) {
    probes.forEach(({ name }, index) => {
      const after = candidate[path]?.[index]
      if (before[index] !== after) {
        found.push(`${path} ${name}: ${before[index]} -> ${after}`)
      }
    })
  }
  return found
}

/**
 * Reads the value that follows an option.
 *
 * @param {string[]} args - Arguments
 * @param {string} name - Option name
 * @returns {string|undefined} Value, when the option is given
 */
function getValue(args, name) {
  const index = args.indexOf(name)
  return index < 0 ? undefined : args[index + 1]
}

/**
 * Runs the comparison, or saves a snapshot, and prints the result.
 *
 * @returns {Promise<void>}
 */
async function main() {
  const args = process.argv.slice(2)
  const sites = args
    .filter((arg) => arg.startsWith('http'))
    .map((arg) => arg.replace(/\/$/, ''))
  const save = getValue(args, '--save')
  const against = getValue(args, '--against')
  if (sites.length !== (save || against ? 1 : 2)) {
    console.error(
      'Usage: node scripts/parity.js <reference> <candidate> | <candidate> --save <file> | <candidate> --against <file>'
    )
    process.exit(2)
  }
  const candidate = sites.at(-1)
  let options = {
    limit: Number(getValue(args, '--limit') ?? 0),
    shapes: args.includes('--shapes'),
    styles: args.includes('--styles')
  }
  let before
  if (against) {
    before = JSON.parse(await readFile(against, 'utf8'))
    options = before.options
  }
  const paths = before
    ? Object.keys(before.pages)
    : await getPaths(sites[0], options.limit)
  if (save) {
    const snapshot = { options, ...(await collect(candidate, paths, options)) }
    await writeFile(save, JSON.stringify(snapshot))
    console.info(`${paths.length} addresses saved to ${save}`)
    return
  }
  before ??= await collect(sites[0], paths, options)
  const after = await collect(candidate, paths, options)
  const differences = [
    ...paths.flatMap((path) =>
      compare(before.pages[path], after.pages[path], options.shapes).map(
        (line) => `${path} ${line}`
      )
    ),
    ...compareStyles(before.styles, after.styles)
  ]
  console.info(
    `${paths.length} addresses compared, ${differences.length} difference(s)`
  )
  differences.sort().forEach((line) => console.info(`  ${line}`))
  process.exit(differences.length ? 1 : 0)
}

await main()
