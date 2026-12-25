/**
 * @fileoverview Worker configuration.
 *
 * The Worker has its own name, so a deploy can't replace the live `website`
 * Worker. The bucket is simulated on this computer during local development.
 */
export default {
  worker: {
    name: 'website-astro',
    compatibilityDate: '2026-04-24',
    compatibilityFlags: ['nodejs_compat'],
    assets: { htmlHandling: 'drop-trailing-slash' },
    env: {
      ASSETS: { type: 'assets' },
      CONTENT_BUCKET: { type: 'r2', name: 'axivo-website' }
    }
  }
}
