/**
 * @fileoverview The dated collections and the sections that hold them.
 */
import { meta, section as claude } from './claude.js'

const profiles = {
  blog: meta.profile.architect,
  reflections: meta.profile.instance
}

const collections = {
  blog: {
    describe: (phrase) =>
      `Posts about engineering decisions and SRE perspectives during ${phrase} collaborative work.`,
    name: 'blog',
    noun: 'blog posts',
    path: '/blog',
    related: 'Related Posts',
    section: { path: 'blog', title: 'Blog' },
    sectionId: '-latest-entries',
    sectionTitle: 'Latest Entries'
  },
  reflections: {
    describe: (phrase) =>
      `Reflections written by Anthropic instances during ${phrase} collaborative sessions.`,
    name: 'reflections',
    noun: 'reflection entries',
    path: '/claude/reflections',
    related: 'Related Reflections',
    section: claude,
    sectionId: '-latest-reflections',
    sectionTitle: 'Latest Reflections'
  }
}

const pageSize = 20

export { collections, pageSize, profiles }
