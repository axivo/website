/**
 * @fileoverview Variables of the K3s Cluster section.
 */
const meta = {
  os: { previous_version: '22.04', version: '24.04' },
  source: { path: 'k3s-cluster', title: 'K3s Cluster' }
}

const repository = {
  applications: { home: 'github.com/axivo/k3s-applications', tag: 'main' },
  home: 'github.com/axivo/k3s-cluster',
  tag: 'main'
}

const section = {
  logo: {
    dark: '/k3s-cluster/title-dark.svg',
    height: 32,
    light: '/k3s-cluster/title.svg',
    width: 131
  },
  navigation: [
    { href: '/k3s-cluster/wiki', title: 'Documentation' },
    { href: '/k3s-cluster/tutorials', title: 'Tutorials' }
  ],
  path: meta.source.path,
  repository: `https://${repository.home}`,
  title: meta.source.title
}

export { meta, repository, section }
