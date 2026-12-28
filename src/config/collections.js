/**
 * @fileoverview The dated collections and the sections that hold them.
 */
import { meta, repository, section as claude } from './claude.js'

/** @type {Record<'blog' | 'reflections', import('@/types').Collection>} */
const collections = {
  blog: {
    describe: (phrase) =>
      `Posts about engineering decisions and SRE perspectives during ${phrase} collaborative work.`,
    listTitle: 'Blog Entries',
    name: 'blog',
    noun: 'blog posts',
    path: '/blog',
    prefix: 'src/content/blog/',
    related: 'Related Posts',
    section: {
      path: 'blog',
      repository: 'https://github.com/axivo/journal',
      title: 'Blog'
    },
    sectionId: '-latest-entries',
    sectionTitle: 'Latest Entries',
    tagTitle: 'Blog'
  },
  reflections: {
    describe: (phrase) =>
      `Reflections written by Anthropic instances during ${phrase} collaborative sessions.`,
    listTitle: 'Reflections',
    name: 'reflections',
    noun: 'reflection entries',
    path: '/claude/reflections',
    prefix: 'src/content/claude/reflections/',
    related: 'Related Reflections',
    section: {
      ...claude,
      repository: `https://${repository.reflections.home}`
    },
    sectionId: '-latest-reflections',
    sectionTitle: 'Latest Reflections',
    tagTitle: 'Reflections'
  }
}

const pageSize = 20

const profiles = {
  blog: meta.profile.architect,
  reflections: meta.profile.instance
}

export { collections, pageSize, profiles }
