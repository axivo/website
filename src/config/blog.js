/**
 * @fileoverview Variables of the Blog section.
 */
const meta = {
  source: { path: 'blog', title: 'Blog' }
}

const repository = {
  home: 'github.com/axivo/journal'
}

const section = {
  path: meta.source.path,
  repository: `https://${repository.home}`,
  title: meta.source.title
}

export { meta, repository, section }
