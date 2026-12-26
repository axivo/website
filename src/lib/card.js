/**
 * @fileoverview Layout of the social card drawn by the /og route.
 *
 * The renderer reads inline styles only, so none of the site's CSS applies.
 */

const marks = {
  bold: { fontWeight: 700 },
  code: {
    backgroundColor: 'rgba(0,0,0,0.03)',
    border: '1px solid rgba(0,0,0,0.04)',
    borderRadius: 5,
    fontFamily: 'JetBrains Mono',
    fontSize: '0.9em',
    lineHeight: 1.4,
    padding: '2px 6px'
  },
  italic: { fontStyle: 'italic' },
  plain: {}
}

/**
 * Builds one element of the card.
 *
 * @param {string} type - Tag name
 * @param {object} style - Inline styles
 * @param {*} [children] - Element content
 * @returns {object} Element in the shape the renderer reads
 */
function element(type, style, children) {
  return { key: null, props: { children, style }, type }
}

/**
 * Splits markdown into word tokens by formatting. Code runs stay whole.
 *
 * @param {string} input - Markdown source
 * @returns {object[]} Tokens with their type and text
 */
function parseMarkdown(input) {
  const pattern = /(`[^`]+`)|(\*\*[^*]+\*\*)|((?<!\w)_[^_]+_(?!\w))/g
  const tokens = []
  const split = (text, type) => {
    for (const word of text.split(/\s+/).filter(Boolean)) {
      tokens.push({ text: word, type })
    }
  }
  let last = 0
  for (const match of input.matchAll(pattern)) {
    split(input.slice(last, match.index), 'plain')
    if (match[1]) {
      tokens.push({ text: match[1].slice(1, -1), type: 'code' })
    } else if (match[2]) {
      split(match[2].slice(2, -2), 'bold')
    } else {
      split(match[3].slice(1, -1), 'italic')
    }
    last = match.index + match[0].length
  }
  split(input.slice(last), 'plain')
  return tokens
}

/**
 * Lays out the title and description over the base image, whose right half
 * carries the logo. A gradient fades a long description out.
 *
 * @param {object} card - Card content
 * @param {string} card.base - Data URL of the base image
 * @param {string} card.description - Page description
 * @param {string} card.title - Page title
 * @returns {object} Card element
 */
function getCard({ base, description, title }) {
  const words = parseMarkdown(description).map(({ text, type }) =>
    element('span', { ...marks[type], whiteSpace: 'pre-wrap' }, text)
  )
  return element(
    'div',
    {
      backgroundImage: `url(${base})`,
      backgroundSize: '1200px 630px',
      boxSizing: 'border-box',
      color: '#000',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: 'Inter',
      height: '100%',
      justifyContent: 'center',
      paddingLeft: 114,
      paddingRight: 543,
      width: '100%'
    },
    [
      element(
        'div',
        {
          fontSize: 64,
          fontWeight: 700,
          letterSpacing: '-2px',
          lineHeight: 1.1
        },
        title
      ),
      element(
        'div',
        {
          display: 'flex',
          height: 180,
          marginTop: 12,
          overflow: 'hidden',
          position: 'relative'
        },
        [
          element(
            'div',
            {
              alignContent: 'flex-start',
              color: '#333',
              columnGap: '0.28em',
              display: 'flex',
              flexWrap: 'wrap',
              fontSize: 32,
              lineHeight: 1.4
            },
            words
          ),
          element('div', {
            background: 'linear-gradient(to bottom, rgba(255,255,255,0), #fff)',
            bottom: 0,
            height: 180,
            left: 0,
            position: 'absolute',
            right: 0
          })
        ]
      )
    ]
  )
}

export { getCard }
