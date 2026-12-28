/**
 * @fileoverview Shapes of the data passed between pages, components and
 * libraries.
 */
import type { Root } from 'hast'

/** What a node of an entry is drawn with: an HTML tag or a component. */
export type TagName =
  ((props: Record<string, unknown>) => unknown) | import('astro/types').HTMLTag

/** A link of a sidebar, a trail or a pager. Folders hold children. */
export interface TreeNode {
  children?: TreeNode[]
  closed?: boolean
  href?: string
  name?: string
  title: string
}

/** A heading listed in the table of contents. */
export interface TocHeading {
  depth: number
  slug: string
  text: string
}

/** A navbar entry: a link, or a menu of projects. */
export interface MenuItem {
  description?: string
  href?: string
  icon?: string
  items?: (MenuItem & { href: string })[]
  title: string
}

/** A part of the site with its own logo and tabs. */
export interface Section {
  labels?: Record<string, string>
  logo?: { dark: string; height: number; light: string; width: number }
  navigation?: (MenuItem & { href: string })[]
  order?: Record<string, string[]>
  path: string
  repository: string
  title: string
}

/** A dated collection of `src/config/collections.js`. */
export interface Collection {
  describe: (phrase: string) => string
  listTitle: string
  name: 'blog' | 'reflections'
  noun: string
  path: string
  prefix: string
  related: string
  section: Section
  sectionId: string
  sectionTitle: string
  tagTitle: string
}

/** Frontmatter of an entry, as its manifest holds it. */
export interface PostData {
  author: string
  date: string
  description?: string
  lastModified?: string
  source?: string
  tags: string[]
  template?: string
  title: string
}

/** An entry of a manifest. */
export interface Post {
  data: PostData
  features?: { highlight?: Record<string, string[]> }
  href: string
  id: string
  key: string
}

/** One node of an entry's syntax tree, HTML or component. */
export interface EntryTree {
  children?: EntryTree[]
  name?: string | null
  properties?: Record<string, unknown>
  tagName?: string
  type: string
  value?: string
}

/** The body of one entry, parsed. */
export interface EntryBody {
  headings: TocHeading[]
  source: string
  tree: Root
}

/** What an address of a collection shows. */
export interface Page {
  date?: string
  entry?: EntryBody
  kind: 'date' | 'entry' | 'front' | 'moved' | 'tag' | 'tags'
  post?: Post
  posts: Post[]
  tag?: string
}
