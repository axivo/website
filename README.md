# AXIVO

Website powered by [Astro](https://astro.build), deployed to Cloudflare Workers.

## Local Development

For local development and testing, use the following commands:

```shell
# Install the dependencies
npm install

# Build and preview on the Cloudflare Workers runtime
npm run preview

# Run the tests
npm test
```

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
