/**
 * @fileoverview Components of an entry are found by name.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getComponent } from '../src/lib/jsx.js'

test('members are found, inherited names are not', () => {
  const Tab = () => {}
  const components = { Tabs: Object.assign(() => {}, { Tab }) }
  assert.equal(getComponent(components, 'Tabs.Tab'), Tab)
  assert.equal(getComponent(components, 'Missing.Tab'), undefined)
  assert.equal(getComponent(components, 'constructor'), undefined)
})
