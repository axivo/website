/**
 * @fileoverview Tells the content of this repository from R2 entries.
 */
import { resolve, sep } from 'node:path'

const own = resolve('src/content') + sep

/**
 * Tells whether a file sits in the content this repository owns.
 *
 * @param {object} file - Unified file
 * @returns {boolean} False for R2 entries and files without a path
 */
function isOwn(file) {
  return Boolean(file.path) && resolve(file.path).startsWith(own)
}

export { isOwn }
