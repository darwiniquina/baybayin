import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isCorrectDrawing, shapeDistance } from './drawing.ts'

const SIZE = 16

function grid(cells: [number, number][]): Uint8Array {
  const g = new Uint8Array(SIZE * SIZE)
  for (const [x, y] of cells) g[y * SIZE + x] = 1
  return g
}

const line = (from: number, to: number, at: (i: number) => [number, number]) =>
  Array.from({ length: to - from + 1 }, (_, i) => at(from + i))

// Two look-alike shapes: an "L" and a "J" (mirror), plus a box.
const L = grid([...line(2, 13, (i) => [2, i]), ...line(2, 13, (i) => [i, 13])])
const J = grid([...line(2, 13, (i) => [13, i]), ...line(2, 13, (i) => [i, 13])])
const BOX = grid([
  ...line(2, 13, (i) => [2, i]), ...line(2, 13, (i) => [13, i]),
  ...line(2, 13, (i) => [i, 2]), ...line(2, 13, (i) => [i, 13]),
])
const templates = new Map([['L', L], ['J', J], ['BOX', BOX]])

const shakyL = grid([...line(2, 13, (i) => [2 + (i % 3 === 0 ? 1 : 0), i]), ...line(3, 13, (i) => [i, 12])])

test('a shaky copy is closest to its own template and accepted', () => {
  assert.ok(shapeDistance(shakyL, L, SIZE) < shapeDistance(shakyL, J, SIZE))
  assert.ok(isCorrectDrawing(shakyL, 'L', templates, SIZE))
})

test('a look-alike is rejected', () => {
  assert.ok(!isCorrectDrawing(shakyL, 'J', templates, SIZE))
})

test('a drawing with extra strokes is not the simpler shape', () => {
  assert.ok(!isCorrectDrawing(BOX, 'L', templates, SIZE))
})

test('an empty drawing is never correct', () => {
  assert.equal(shapeDistance(new Uint8Array(SIZE * SIZE), L, SIZE), Infinity)
  assert.ok(!isCorrectDrawing(new Uint8Array(SIZE * SIZE), 'L', templates, SIZE))
})

test('a slightly tilted copy is still accepted', () => {
  const tiltedL = grid([...line(2, 13, (i) => [2 + (i > 7 ? 1 : 0), i]), ...line(3, 13, (i) => [i, 13 - (i > 8 ? 1 : 0)])])
  assert.ok(isCorrectDrawing(tiltedL, 'L', templates, SIZE))
})
