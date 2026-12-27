/**
 * @fileoverview A deploy of main never skips the purge in silence.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const cwd = fileURLToPath(new URL('../../', import.meta.url))

/**
 * Runs the purge script for a branch, without zone credentials.
 *
 * @param {string} branch - Branch of the build
 * @returns {number} Exit code
 */
function purge(branch) {
  const env = { PATH: process.env.PATH, WORKERS_CI_BRANCH: branch }
  return spawnSync('node', ['scripts/purge.js'], { cwd, env }).status
}

test('missing credentials fail main, and only main', () => {
  assert.equal(purge('main'), 1)
  assert.equal(purge('feat/x'), 0)
})
