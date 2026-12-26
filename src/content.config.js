/**
 * @fileoverview Content collections.
 */
import { glob } from 'astro/loaders'
import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'

/**
 * Defines a collection of documentation pages.
 *
 * @param {string} folder - Folder under src/content
 * @returns {object} Collection definition
 */
function docs(folder) {
  return defineCollection({
    loader: glob({ base: `./src/content/${folder}`, pattern: '**/*.mdx' }),
    // A mistyped key fails the build instead of being dropped.
    schema: z.strictObject({
      description: z.string().optional(),
      seoTitle: z.string().optional(),
      title: z.string()
    })
  })
}

export const collections = {
  claude: docs('claude'),
  cluster: docs('k3s-cluster')
}
