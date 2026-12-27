/**
 * @fileoverview Dated entries are found by their address, listed by date and
 * related by their tags.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  formatDate,
  getCrumbs,
  getNodes,
  getPage,
  getRelated,
  getTags,
  toFrontmatter
} from '../../../src/lib/content/posts.js'

/**
 * Builds an entry the way the list of a collection holds it.
 *
 * @param {string} id - YYYY/MM/DD/slug
 * @param {string[]} [tags] - Tags of the entry
 * @returns {object} Entry
 */
function setPost(id, tags = []) {
  return { data: { tags, title: id }, href: `/blog/${id}`, id }
}

const posts = [
  setPost('2026/02/03/newest', ['astro', 'sre']),
  setPost('2026/01/15/middle', ['astro']),
  setPost('2025/12/31/oldest', ['helm'])
]

test('an address names the page it shows', () => {
  assert.deepEqual(getPage(posts), { kind: 'front' })
  assert.deepEqual(getPage(posts, 'tags'), { kind: 'tags' })
  assert.deepEqual(getPage(posts, 'tags/sre'), { kind: 'tag', tag: 'sre' })
  assert.deepEqual(getPage(posts, '2026/01'), {
    date: '2026/01',
    kind: 'date'
  })
  assert.equal(getPage(posts, '2026/01/15/middle').post, posts[1])
})

test('an old address without a day leads to the entry', () => {
  assert.deepEqual(getPage(posts, '2026/01/middle'), {
    kind: 'moved',
    post: posts[1]
  })
})

test('an address without entries names no page', () => {
  for (const path of ['tags/none', '2024', '2026/03', '2026/02/middle', 'x']) {
    assert.equal(getPage(posts, path), undefined, path)
  }
})

test('the path bar links each part of a date', () => {
  assert.deepEqual(getCrumbs('2026/02/03', '/blog'), [
    { href: '/blog/2026', title: '2026' },
    { href: '/blog/2026/02', title: 'February' },
    { href: '/blog/2026/02/03', title: '3' }
  ])
})

test('the sidebar lists the newest year first, open, its months in calendar order', () => {
  const [home, newest, older] = getNodes(posts, { path: '/blog' })
  assert.deepEqual(home, { href: '/blog', title: 'Home' })
  assert.equal(newest.title, '2026')
  assert.equal(newest.closed, undefined)
  assert.equal(older.closed, true)
  assert.deepEqual(
    newest.children.map((month) => month.title),
    ['January', 'February']
  )
  assert.deepEqual(newest.children[1].children[0].children, [
    { href: '/blog/2026/02/03/newest', title: '2026/02/03/newest' }
  ])
})

test('related entries share a tag and leave the current one out', () => {
  assert.deepEqual(getRelated(posts[0], posts), [posts[1]])
  assert.deepEqual(getRelated(posts[2], posts), [])
  const many = [1, 2, 3, 4].map((day) => setPost(`2026/03/0${day}/a`, ['sre']))
  const picked = getRelated(posts[0], many)
  assert.equal(new Set(picked).size, 2)
  assert.deepEqual(getRelated(posts[0], many), picked)
})

test('tags are counted in alphabetical order', () => {
  assert.deepEqual(getTags(posts), [
    ['astro', 2],
    ['helm', 1],
    ['sre', 1]
  ])
})

test('the frontmatter leaves out what an entry lacks', () => {
  assert.equal(
    toFrontmatter({ author: '', tags: ['sre'], title: 'A "title"' }),
    '---\ntitle: "A \\"title\\""\ntags: ["sre"]\n---\n\n'
  )
})

test('a date reads the way page titles do', () => {
  assert.equal(formatDate('2026'), '2026')
  assert.equal(formatDate('2026/02'), 'February 2026')
  assert.equal(formatDate('2026/02/03'), 'February 3, 2026')
})
