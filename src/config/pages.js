/**
 * @fileoverview Landing pages that are not content entries.
 */
const landings = [
  {
    description:
      'AXIVO publishes open-source projects built with **care** for the craft, spanning AI collaboration, infrastructure, and technical writing.',
    route: '/'
  },
  {
    description:
      'Scalable framework enabling Anthropic instances to use specialized profiles, persistent memory and methodologies.',
    route: '/claude'
  },
  {
    description:
      'High availability Kubernetes cluster deployed with Ansible, with documentation and tutorials to deploy, manage and monitor your cluster.',
    route: '/k3s-cluster'
  }
]

const [home, claude, cluster] = landings

export { claude, cluster, home, landings }
