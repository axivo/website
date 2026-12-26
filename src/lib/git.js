/**
 * @fileoverview Last commit date of each content file, read at build time.
 */
import { execFileSync } from 'node:child_process'

/**
 * The commits that moved the site to Astro. They rewrote every page without
 * changing what it says, so they don't count as updates.
 */
const MIGRATION = '572549d..9c2cefc'

/**
 * Runs a git command.
 *
 * @param {string[]} args - Arguments
 * @param {string} cwd - Folder inside the repository
 * @returns {string} Output
 */
function git(args, cwd) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024
  })
}

/**
 * Maps each tracked content and page file to the date of the last commit that
 * changed it, following the file across moves and passing over the migration. A
 * file that only the migration ever touched keeps that date. Cloudflare builds
 * from a shallow clone, where every file would carry the newest date, so the
 * history is fetched first. A folder without history, such as a plain copy,
 * gives an empty map and a warning.
 *
 * @param {string} [cwd] - Site folder
 * @param {string} [skip] - Commit range that doesn't count, empty for none
 * @returns {object} File path to ISO date
 */
function getTimestamps(cwd = process.cwd(), skip = MIGRATION) {
  const dates = {}
  try {
    if (git(['rev-parse', '--is-shallow-repository'], cwd).trim() === 'true') {
      git(['fetch', '--unshallow'], cwd)
    }
    const ignored = new Set(
      skip ? git(['rev-list', skip], cwd).split('\n') : []
    )
    const files = git(['ls-files', '-z', 'src/content', 'src/pages'], cwd)
    for (const file of files.split('\0').filter(Boolean)) {
      const commits = git(
        [
          'log',
          '--no-show-signature',
          '--follow',
          '--format=%H %aI',
          '--',
          file
        ],
        cwd
      )
        .split('\n')
        .filter(Boolean)
        .map((line) => line.split(' '))
      const found =
        commits.find(([hash]) => !ignored.has(hash)) ?? commits.at(0)
      if (found) {
        dates[file] = found[1]
      }
    }
  } catch (error) {
    console.warn(`Sitemap dates from git are missing: ${error.message}`)
  }
  return dates
}

export { getTimestamps }
