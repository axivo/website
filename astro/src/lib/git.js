/**
 * @fileoverview Last commit date of each content file, read at build time.
 */
import { execFileSync } from 'node:child_process'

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
 * Maps each tracked file under src/content to its last commit date. Cloudflare
 * builds from a shallow clone, where every file would carry the newest date, so
 * the history is fetched first. A folder without history, such as a plain copy,
 * gives an empty map and a warning.
 *
 * @param {string} [cwd] - Site folder
 * @returns {object} File path to ISO date
 */
function getTimestamps(cwd = process.cwd()) {
  const dates = {}
  try {
    if (git(['rev-parse', '--is-shallow-repository'], cwd).trim() === 'true') {
      git(['fetch', '--unshallow'], cwd)
    }
    const log = git(
      ['log', '--relative', '--name-only', '--format=%x00%cI', 'src/content'],
      cwd
    )
    for (const commit of log.split('\0').slice(1)) {
      const [date, ...files] = commit.split('\n').filter(Boolean)
      for (const file of files) {
        dates[file] ??= date
      }
    }
  } catch (error) {
    console.warn(`Sitemap dates from git are missing: ${error.message}`)
  }
  return dates
}

export { getTimestamps }
