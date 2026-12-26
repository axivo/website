/**
 * @fileoverview Plain text for tags and lists that don't draw markdown.
 */

/**
 * Removes code, bold and emphasis marks. Underscores inside a word stay.
 *
 * @param {string} [text] - Description with possible markdown marks
 * @returns {string|undefined} Words alone
 */
function toPlain(text) {
  return text
    ?.replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(?<!\w)_([^_]+)_(?!\w)/g, '$1')
}

export { toPlain }
