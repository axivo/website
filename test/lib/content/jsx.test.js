/**
 * @fileoverview Components of an entry are found by name.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { toHast } from '../../../src/lib/content/markdown.js'
import { getComponent, toProps } from '../../../src/lib/content/jsx.js'

test('members are found, inherited names are not', () => {
  const Tab = () => {}
  const components = { Tabs: Object.assign(() => {}, { Tab }) }
  assert.equal(getComponent(components, 'Tabs.Tab'), Tab)
  assert.equal(getComponent(components, 'Missing.Tab'), undefined)
  assert.equal(getComponent(components, 'constructor'), undefined)
})

test('negative numbers reach a component as written', async () => {
  const tree = await toHast('<Var data={[-1, 2]} size={-3} />')
  assert.deepEqual(toProps(tree.children[0]), { data: [-1, 2], size: -3 })
})
