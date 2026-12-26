/**
 * @fileoverview Worker configuration.
 *
 * The Worker has its own name and no domain, so a deploy can't replace the
 * live `website` Worker: it answers on workers.dev only. The bucket is
 * simulated on this computer during local development. A deployed Worker binds
 * the real bucket, and its routes only read it.
 */
export default {
  worker: {
    name: 'website-astro',
    entrypoint: './src/worker.js',
    compatibilityDate: '2026-04-24',
    compatibilityFlags: ['nodejs_compat'],
    assets: { htmlHandling: 'drop-trailing-slash' },
    observability: { enabled: true },
    previewUrls: true,
    workersDev: true,
    env: {
      ASSETS: { type: 'assets' },
      CONTENT_BUCKET: { type: 'r2', name: 'axivo-website' },
      PAGE_CACHE: { type: 'kv' }
    }
  }
}
