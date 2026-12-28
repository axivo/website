/**
 * @fileoverview Worker configuration.
 *
 * The Worker serves axivo.com; its domain is set in the dashboard. The bucket is
 * simulated on this computer during local development. A deployed Worker binds
 * the real bucket, and its routes only read it.
 */

export default {
  worker: {
    assets: { htmlHandling: 'drop-trailing-slash' },
    compatibilityDate: '2026-11-30',
    compatibilityFlags: ['global_fetch_strictly_public', 'nodejs_compat'],
    entrypoint: './src/worker.js',
    env: {
      ASSETS: { type: 'assets' },
      CONTENT_BUCKET: { name: 'axivo-website', type: 'r2' },
      PAGE_CACHE: { type: 'kv' }
    },
    name: 'website',
    observability: {
      enabled: true,
      logs: { invocationLogs: false },
      traces: { enabled: false }
    },
    previewUrls: true,
    workersDev: false
  }
}
