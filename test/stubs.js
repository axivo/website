/**
 * @fileoverview Lets a test import modules written for the build: the `@/`
 * alias is resolved, and names only the build knows answer with the source
 * given here. So is `import.meta.env`, which the build writes in.
 */
import { registerHooks } from 'node:module'

/**
 * Registers the stubs, before the module under test is imported.
 *
 * @param {object} stubs - Import name, or file ending, to module source
 * @param {object} [env] - Values of `import.meta.env` in the source files
 */
function setStubs(stubs, env) {
  registerHooks({
    load: (url, context, next) => {
      const result = next(url, context)
      if (!env || !url.startsWith(new URL('../src/', import.meta.url).href)) {
        return result
      }
      const source = `import.meta.env = ${JSON.stringify(env)}\n${result.source}`
      return { ...result, source }
    },
    resolve: (specifier, context, next) => {
      const name = Object.keys(stubs).find((key) => specifier.endsWith(key))
      if (name) {
        const url = `data:text/javascript,${encodeURIComponent(stubs[name])}`
        return { shortCircuit: true, url }
      }
      if (specifier.startsWith('@/')) {
        const url = new URL(`../src/${specifier.slice(2)}`, import.meta.url)
        return next(url.href, context)
      }
      return next(specifier, context)
    }
  })
}

export { setStubs }
