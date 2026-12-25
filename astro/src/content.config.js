/**
 * @fileoverview Content collections.
 */
import { r2 } from '@/loaders/r2.js'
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
    schema: z.object({
      description: z.string().optional(),
      seoTitle: z.string().optional(),
      title: z.string()
    })
  })
}

/**
 * Defines a collection of dated entries kept in R2.
 *
 * @param {string} name - Collection name
 * @param {string} prefix - Bucket key prefix
 * @returns {object} Collection definition
 */
function posts(name, prefix) {
  return defineCollection({
    loader: r2(name, prefix),
    schema: z.object({
      author: z.string(),
      date: z.coerce.string(),
      description: z.string().optional(),
      lastModified: z.coerce.string(),
      source: z.string(),
      tags: z.array(z.string()).default([]),
      template: z.string(),
      title: z.string()
    })
  })
}

export const collections = {
  blog: posts('blog', 'src/content/blog/'),
  reflections: posts('reflections', 'src/content/claude/reflections/'),
  claude: docs('claude'),
  cluster: docs('k3s-cluster')
}
