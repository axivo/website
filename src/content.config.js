/**
 * @fileoverview Content collections.
 */
import { glob } from 'astro/loaders'
import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'

const schema = z.strictObject({
  description: z.string().optional(),
  seoTitle: z.string().optional(),
  title: z.string()
})

/**
 * Defines a collection of documentation pages. A mistyped frontmatter key fails
 * the build instead of being dropped.
 *
 * @param {string} folder - Folder under src/content
 * @returns {ReturnType<typeof defineCollection<typeof schema>>} Collection definition
 */
function docs(folder) {
  return defineCollection({
    loader: glob({ base: `./src/content/${folder}`, pattern: '**/*.mdx' }),
    schema
  })
}

export const collections = {
  claude: docs('claude'),
  cluster: docs('k3s-cluster')
}
