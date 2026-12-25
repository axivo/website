/**
 * @fileoverview Configuration variables for the k3s-cluster subsection.
 *
 * Defines section metadata, Ubuntu OS versions, and repository URLs.
 */

import { meta as website } from '@axivo/website/global'

export const meta = {
  ...website,
  os: {
    previous_version: '22.04',
    version: '24.04'
  },
  redirects: [
    { source: '/k3s-cluster/tutorials/configuration', destination: '/k3s-cluster/tutorials', permanent: true },
    { source: '/k3s-cluster/wiki/:folder(configuration|playbooks)', destination: '/k3s-cluster/wiki', permanent: true },
    { source: '/k3s-cluster/wiki/configuration/roles', destination: '/k3s-cluster/wiki', permanent: true }
  ],
  source: {
    path: 'k3s-cluster',
    title: 'K3s Cluster'
  }
}

export const repository = {
  applications: {
    home: 'github.com/axivo/k3s-applications',
    tag: 'main'
  },
  home: `github.com/axivo/${meta.source.path}`,
  tag: 'main'
}
