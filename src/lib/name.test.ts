import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nameToBaybayin } from './name.ts'

const glyphs = (name: string) => nameToBaybayin(name).map((w) => w.map((s) => s.glyph).join(''))
const romans = (name: string) => nameToBaybayin(name).map((w) => w.map((s) => s.roman).join(' '))

test('consonants pair with the next vowel, lone consonants take the virama', () => {
  assert.deepEqual(romans('darwin'), ['da d wi n'])
  assert.deepEqual(glyphs('darwin'), ['ᜇᜇ᜔ᜏᜒᜈ᜔'])
  assert.deepEqual(glyphs('Ana'), ['ᜀᜈ'])
  assert.deepEqual(glyphs('bituin'), ['ᜊᜒᜆᜓᜁᜈ᜔'])
})

test('ng is one letter', () => {
  assert.deepEqual(romans('angge'), ['a ng ge'])
  assert.deepEqual(glyphs('ngiti'), ['ᜅᜒᜆᜒ'])
})

test('letters Baybayin lacks are swapped for the closest sound', () => {
  assert.deepEqual(romans('Cecilia'), ['se si li a'])
  assert.deepEqual(romans('Carlo'), ['ka d lo'])
  assert.deepEqual(romans('Jose'), ['d yo se'])
  assert.deepEqual(romans('Niño'), ['ni n yo'])
  assert.deepEqual(romans('Félix'), ['pe li k s'])
})

test('words stay separate and junk is ignored', () => {
  assert.deepEqual(romans('  Juan  dela-Cruz! '), ['d yu a n', 'de la k du s'])
  assert.deepEqual(nameToBaybayin('123 !!'), [])
})
