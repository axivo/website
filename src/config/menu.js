/**
 * @fileoverview Navbar entries shared by every section.
 */
const navigation = [
  { href: '/blog', title: 'Blog' },
  {
    items: [
      {
        description: 'Scalable framework for Anthropic instances',
        href: '/claude',
        icon: 'claude',
        title: 'Claude Collaboration Platform'
      },
      {
        description: 'Production-ready Kubernetes automation',
        href: '/k3s-cluster',
        icon: 'kubernetes',
        title: 'K3s Cluster'
      }
    ],
    title: 'Projects'
  }
]

const repository = 'https://github.com/axivo/website'

export { navigation, repository }
