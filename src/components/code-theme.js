/**
 * @fileoverview Custom shiki themes for code highlighting.
 *
 * Patched copies of the github-light and github-dark themes with the
 * site's foreground color for string tokens.
 */

import githubDark from 'shiki/themes/github-dark.mjs'
import githubLight from 'shiki/themes/github-light.mjs'

const overrides = {
  'github-dark': {
    // Sets var(--x-color-slate-200) color for string tokens
    'string,punctuation.definition.string,string punctuation.section.embedded source':
      '#e2e8f0'
  },
  'github-light': {
    // Sets var(--x-color-slate-700) color for string tokens
    'string,punctuation.definition.string,string punctuation.section.embedded source':
      '#314158'
  }
}

/**
 * Returns a copy of the given shiki theme with foreground colors
 * replaced for tokenColors rules whose scope key matches an override.
 * Scope keys may be a single string or a comma-joined array; rules
 * without a match pass through unchanged.
 *
 * @param {object} base - Source shiki theme
 * @param {Record<string, string>} overrides - Scope-key to foreground-hex map
 * @returns {object} Updated theme
 */
function updateTheme(base, overrides) {
  return {
    ...base,
    name: `${base.name}-axivo`,
    tokenColors: base.tokenColors.map(rule => {
      const scopeKey = Array.isArray(rule.scope) ? rule.scope.join(',') : rule.scope
      const foreground = overrides[scopeKey]
      if (!foreground) {
        return rule
      }
      return { ...rule, settings: { ...rule.settings, foreground } }
    })
  }
}

/**
 * Hex literals are required because shiki processes themes at build
 * time in Node, where browser CSS variables do not resolve. When
 * aligning overrides with site-level design tokens, resolve the
 * Tailwind color to its hex form and place that literal in
 * `overrides`.
 */
const darkTheme = updateTheme(githubDark, overrides[githubDark.name] || {})
const lightTheme = updateTheme(githubLight, overrides[githubLight.name] || {})

export { darkTheme, lightTheme }
