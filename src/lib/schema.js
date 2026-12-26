/**
 * @fileoverview Schema.org data for the home page and dated entries.
 */

/**
 * Describes the site and the organization behind it.
 *
 * @param {string} name - Brand name
 * @param {string} url - Site address
 * @returns {object} Schema.org graph
 */
function siteSchema(name, url) {
  const organization = { '@type': 'Organization', name, url }
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', author: organization, name, url },
      organization
    ]
  }
}

/**
 * Describes a dated entry.
 *
 * @param {object} args
 * @param {object} args.author - Profile with name and homepage
 * @param {object} args.data - Entry frontmatter
 * @param {string} args.type - BlogPosting or Article
 * @param {URL} args.url - Entry address
 * @returns {object} Schema.org entry
 */
function entrySchema({ author, data, type, url }) {
  const href = url.href.replace(/\/$/, '')
  return {
    '@context': 'https://schema.org',
    '@type': type,
    author: { '@type': 'Person', name: author.name, url: author.homepage },
    datePublished: data.date,
    headline: data.title,
    image: new URL('/opengraph-image.png', url).href,
    mainEntityOfPage: href,
    url: href
  }
}

export { entrySchema, siteSchema }
