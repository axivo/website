export default {
  worker: {
    name: 'website',
    entrypoint: './src/worker.js',
    compatibilityDate: '2026-04-24',
    compatibilityFlags: ['global_fetch_strictly_public', 'nodejs_compat'],
    assets: { htmlHandling: 'drop-trailing-slash' },
    observability: {
      enabled: true,
      logs: { invocationLogs: false },
      traces: { enabled: false }
    },
    previewUrls: true,
    workersDev: false,
    env: {
      ASSETS: { type: 'assets' },
      CONTENT_BUCKET: { type: 'r2', name: 'axivo-website' },
      PAGE_CACHE: { type: 'kv' }
    }
  }
}
