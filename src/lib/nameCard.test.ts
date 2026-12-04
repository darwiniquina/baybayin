import { test } from 'node:test'
import assert from 'node:assert/strict'
import { displayName, fitFontSize, wrapWidths } from './nameCard.ts'

test('fitFontSize keeps the max when it fits, shrinks long text, and stops at the min', () => {
  const width = (chars: number) => (size: number) => chars * size * 0.5
  assert.equal(fitFontSize(width(4), 840, 230, 60), 230)
  const shrunk = fitFontSize(width(20), 840, 230, 60)
  assert.ok(shrunk < 230 && width(20)(shrunk) <= 840, `size ${shrunk}`)
  assert.equal(fitFontSize(width(200), 840, 230, 60), 60)
})

test('wrapWidths fills each line, and a too-wide word gets its own line', () => {
  assert.deepEqual(wrapWidths([20, 20, 20], 10, 50), [[0, 1], [2]])
  assert.deepEqual(wrapWidths([80, 20], 10, 50), [[0], [1]])
})

test('displayName tidies spacing and capitalizes each word', () => {
  assert.equal(displayName('  maria   clara '), 'Maria Clara')
})
