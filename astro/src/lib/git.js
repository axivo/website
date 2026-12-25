/**
 * @fileoverview Last commit date of each content file, read at build time.
 */
import { execFileSync } from 'node:child_process'

/**
 * Maps each tracked file under src/content to its last commit date. A folder
 * without history, such as a plain copy, gives an empty map and a warning.
 *
 * @returns {object} File path to ISO date
 */
function getTimestamps() {
  const dates = {}
  try {
    const log = execFileSync(
      'git',
      ['log', '--relative', '--name-only', '--format=%x00%cI', 'src/content'],
      { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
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
