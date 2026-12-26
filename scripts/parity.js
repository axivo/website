/**
 * @fileoverview Compares two deployments of the site, a reference and a
 * candidate, address by address. Checks status, redirect target and cache
 * header of every address in the reference sitemap. With `--shapes` it also
 * compares the SVG shapes of every page, for two builds of the same design.
 * With `--styles` it compares computed styles of a few probes in a headless
 * browser, when `playwright-core` is installed.
 *
 * Usage: node scripts/parity.js <reference> <candidate> [--limit N] [--shapes] [--styles]
 *
 * Exits with 1 when a difference is found.
 */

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
 * Compares computed styles of the probes on a few pages. Skips with a notice
 * when `playwright-core` or a browser is not available.
 *
 * @param {string[]} bases - Reference and candidate origins
 * @returns {Promise<string[]>} One line per difference
 */
async function compareStyles(bases) {
  let chromium
  try {
    ;({ chromium } = await import('playwright-core'))
  } catch {
    console.info('Styles skipped: playwright-core is not installed')
    return []
  }
  const found = []
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH
  })
  for (const path of stylePaths) {
    const read = []
    for (const base of bases) {
      const page = await browser.newPage({
        viewport: { height: 900, width: 1280 }
      })
      await page.goto(`${base}${path}`, { waitUntil: 'load' })
      read.push(
        await page.evaluate(
          (list) =>
            list.map(({ props, selector }) => {
              const element = document.querySelector(selector)
              return element
                ? props.map((prop) => getComputedStyle(element)[prop]).join(' ')
                : 'missing'
            }),
          probes
        )
      )
      await page.close()
    }
    probes.forEach(({ name }, index) => {
      if (read[0][index] !== read[1][index]) {
        found.push(`${path} ${name}: ${read[0][index]} -> ${read[1][index]}`)
      }
    })
  }
  await browser.close()
  return found
}

/**
 * Runs the comparison and prints the differences.
 *
 * @returns {Promise<void>}
 */
async function main() {
  const args = process.argv.slice(2)
  const [reference, candidate] = args
    .filter((arg) => arg.startsWith('http'))
    .map((arg) => arg.replace(/\/$/, ''))
  if (!reference || !candidate) {
    console.error(
      'Usage: node scripts/parity.js <reference> <candidate> [--limit N] [--shapes] [--styles]'
    )
    process.exit(2)
  }
  const limitIndex = args.indexOf('--limit')
  const limit = limitIndex < 0 ? 0 : Number(args[limitIndex + 1])
  const shapes = args.includes('--shapes')
  const paths = await getPaths(reference, limit)
  const differences = []
  let next = 0
  const worker = async () => {
    while (next < paths.length) {
      const path = paths[next++]
      const [before, after] = await Promise.all([
        inspect(reference, path, shapes),
        inspect(candidate, path, shapes)
      ])
      for (const line of compare(before, after, shapes)) {
        differences.push(`${path} ${line}`)
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker))
  if (args.includes('--styles')) {
    differences.push(...(await compareStyles([reference, candidate])))
  }
  console.info(
    `${paths.length} addresses compared, ${differences.length} difference(s)`
  )
  differences.sort().forEach((line) => console.info(`  ${line}`))
  process.exit(differences.length ? 1 : 0)
}

await main()
