/**
 * @fileoverview Site identity shared by the layout and its components.
 */
const algolia = {
  apiKey: '94d5f62b378913a136bf09e67182dfc6',
  appId: 'Q87QW4FRL5',
  indices: [{ name: 'axivo.com', searchParameters: { hitsPerPage: 50 } }],
  maxResultsPerGroup: 50
}
const brand = 'AXIVO'
const themeColor = { dark: 'rgb(17,17,17)', light: 'rgb(250,250,250)' }

const metadata = {
  blog: 'metadata/v1/blog.json',
  reflections: 'metadata/v1/reflections.json'
}

const cdn = {
  prefixes: ['blog', 'claude/reflections'],
  url: 'https://cdn.axivo.com/public'
}

export { algolia, brand, cdn, metadata, themeColor }
