# AXIVO

[![License: BSD 3-Clause](https://img.shields.io/badge/License-BSD%203--Clause-blue.svg?style=flat&logo=opensourceinitiative&logoColor=white)](https://github.com/axivo/website/blob/main/LICENSE)
[![Astro](https://img.shields.io/badge/Astro->=7.5.0-BC52EE?style=flat&logo=astro&logoColor=white)](https://astro.build)
[![Node.js](https://img.shields.io/badge/Node.js->=26.0.0-339933?style=flat&logo=node.js&logoColor=white)](https://nodejs.org/)

Website powered by [Astro](https://astro.build), deployed to Cloudflare Workers.

## Local Development

Install [Node.js](https://nodejs.org) 26 or later, then use the following commands:

```shell
# Install the dependencies
npm install

# Develop with live reload
npm run dev

# Build and preview on the Cloudflare Workers runtime
npm run preview

# Run the tests
npm test
```

With `ZONE_DNS_TOKEN` and `ZONE_ID` set, the preview issues a certificate and serves `https://preview.axivo.com:8788`. Without them, it serves plain HTTP on the computer's network address.

### Credentials

Create a `.dev.vars` file in the project root for local builds:

```shell
CONTENT_SOURCE=remote
R2_ACCESS_KEY_ID=<your-access-key-id>
R2_SECRET_ACCESS_KEY=<your-secret-access-key>
R2_ENDPOINT=<your-r2-endpoint>
ZONE_CACHE_TOKEN=<your-zone-cache-token>
ZONE_DNS_TOKEN=<your-zone-dns-token>
ZONE_ID=<your-zone-id>
```

> [!NOTE]
>
> Cloudflare builds need only the `R2_*`, `ZONE_CACHE_TOKEN` and `ZONE_ID` variables, set in the build settings, the keys and token as secrets. Without `CONTENT_SOURCE=remote`, the preview reads what its local bucket already holds, and a fresh clone has no entries.

The project keeps an encrypted copy of `.dev.vars` with [Ansible Vault](https://docs.ansible.com/ansible/latest/cli/ansible-vault.html):

```shell
ansible-vault decrypt --output .dev.vars .dev.vars.enc
```

## Deployment

A merge to `main` starts a Cloudflare build, which tests and builds the site, writes the entry manifests, deploys the Worker and purges the zone cache. New blog and reflection entries show up on the next deploy.

### Rollback

1. In the Cloudflare dashboard, open the `website` Worker, then `Deployments`, and roll back to the previous version
2. Purge the cache of `axivo.com` from the zone's `Caching` settings, as pages are cached for a year

## Dependency Management

This project uses [Renovate](https://github.com/renovatebot/renovate) to automatically manage `npm` dependencies. Renovate creates pull requests when new major or minor versions are available.

To update the dependencies, use the following commands:

```shell
# Review the outdated dependencies
npm outdated

# Update the dependencies
npm update
```

> [!NOTE]
>
> The `npm update` command applies updates within existing `package.json` semver ranges.

## Code Formatting

This project uses [Prettier](https://prettier.io) with [prettier-plugin-astro](https://github.com/withastro/prettier-plugin-astro) and [prettier-plugin-tailwindcss](https://github.com/tailwindlabs/prettier-plugin-tailwindcss) to format Astro files and sort Tailwind CSS utility classes in `@apply` directives and `class` attributes.

To format the files, use the following command:

```shell
npm run format
```
