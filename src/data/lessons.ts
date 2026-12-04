// Baybayin Unicode block (U+1700). Kudlit and virama are combining marks
// that attach to the consonant before them.
export const KUDLIT_I = 'ᜒ' // mark above: e / i
export const KUDLIT_U = 'ᜓ' // mark below: o / u
export const VIRAMA = '᜔' // krus-kudlit: cancels the vowel

export type Item = {
  roman: string
  // One part for a single character, one part per syllable for a word.
  parts: string[]
  hint?: string // memory hint on its study card
  sounds?: string[] // words only: the sound of each part
}

export type Host = 'ba' | 'tarsier' | 'carabao'
export const HOST_NAMES: Record<Host, string> = { ba: 'Ba', tarsier: 'Tarsier', carabao: 'Kalabaw' }

export type Lesson = {
  id: string
  title: string
  host: Host // the character who teaches it
  tip: string // the lesson's one idea, said on its first study card
  demo: Item[] // shown in a row on that card to illustrate the tip
  join?: '→' | '+' // between demo items; '+' puts '=' before the last
  items: Item[]
}

export type Unit = {
  title: string
  description: string
  lessons: Lesson[]
}

const char = (roman: string, glyph: string, hint?: string): Item => ({ roman, parts: [glyph], hint })

// Shape hints describe the Noto Sans Tagalog glyphs this app shows.
const VOWELS = [
  char('a', 'ᜀ', 'A check mark with two little bars across its stem.'),
  char('e / i', 'ᜁ', 'A wide wave with a small curl hanging under it.'),
  char('o / u', 'ᜂ', 'Easy: it looks just like the number 3.'),
]

const SHAPE_HINTS: Record<string, string> = {
  b: 'A round shape with a dent on top, like an upside-down heart.',
  k: 'Like a capital I with a wavy top.',
  d: 'A sideways C with a wave on top.',
  g: 'Like the number 3 with a tall stick beside it.',
  h: 'The simplest one: a single gentle wave.',
  l: 'A wavy flag with a zigzag hanging under it.',
  m: 'A closed loop with a long tail swooping up to the right.',
  n: 'A round arch with a zigzag inside.',
  ng: 'A small curl sitting on top of a wide 3.',
  p: 'Like ma, but the loop is left open.',
  s: 'Looks like a 1 and a 3 joined together.',
  t: 'A long swoosh with a little hook at its foot.',
  w: 'Like a U with a curl at its top left.',
  y: 'A wavy line that ends in a loop on the right.',
}

// Consonant romanization without the inherent "a", for building syllables.
export const CONSONANTS: [string, string][] = [
  ['b', 'ᜊ'], ['k', 'ᜃ'], ['d', 'ᜇ'], ['g', 'ᜄ'], ['h', 'ᜑ'], ['l', 'ᜎ'], ['m', 'ᜋ'],
  ['n', 'ᜈ'], ['ng', 'ᜅ'], ['p', 'ᜉ'], ['s', 'ᜐ'], ['t', 'ᜆ'], ['w', 'ᜏ'], ['y', 'ᜌ'],
]

const withA = (c: [string, string]) => char(c[0] + 'a', c[1], SHAPE_HINTS[c[0]])
const withI = (c: [string, string]) =>
  char(`${c[0]}e / ${c[0]}i`, c[1] + KUDLIT_I, `The mark above turns ${c[0]}a into ${c[0]}i.`)
const withU = (c: [string, string]) =>
  char(`${c[0]}o / ${c[0]}u`, c[1] + KUDLIT_U, `The mark below turns ${c[0]}a into ${c[0]}u.`)
const consonant = (roman: string) => CONSONANTS.find((c) => c[0] === roman)!

// syllables: the word's sounds split by '-', one per part, e.g. 'ku-bo'.
const word = (syllables: string, hint: string, ...parts: string[]): Item => ({
  roman: syllables.replaceAll('-', ''),
  parts,
  hint,
  sounds: syllables.split('-'),
})

// A short course: five lessons, each study cards then seven questions, about 10 minutes in all.
export const UNITS: Unit[] = [
  {
    title: 'The letters',
    description: 'Vowels, then consonants that carry an "a"',
    lessons: [
      {
        id: 'vowels',
        title: 'A, E/I, O/U',
        host: 'ba',
        tip: 'Baybayin has only three vowels. E and I share one, O and U share one.',
        demo: VOWELS,
        items: VOWELS,
      },
      {
        id: 'cons-1',
        title: 'Ba to Ma',
        host: 'tarsier',
        tip: 'Every consonant already says "a". This one is ba, not just b.',
        demo: ['b', 'k', 'm'].map(consonant).map(withA),
        items: CONSONANTS.slice(0, 7).map(withA),
      },
      {
        id: 'cons-2',
        title: 'Na to Ya',
        host: 'carabao',
        tip: 'Seven more and you know every letter. Ng is a single letter here.',
        demo: ['n', 'ng'].map(consonant).map(withA),
        items: CONSONANTS.slice(7).map(withA),
      },
    ],
  },
  {
    title: 'Reading words',
    description: 'A small mark changes the vowel',
    lessons: [
      {
        id: 'kudlit',
        title: 'Kudlit marks',
        host: 'tarsier',
        tip: 'A mark above turns ba into bi. A mark below turns it into bu.',
        demo: [withA(consonant('b')), withI(consonant('b')), withU(consonant('b'))],
        join: '→',
        items: CONSONANTS
          .filter(([roman]) => ['b', 'k', 'm'].includes(roman))
          .flatMap((c) => [withI(c), withU(c)]),
      },
      {
        id: 'words',
        title: 'First words',
        host: 'carabao',
        tip: 'Words are just syllables in a row. Read them one by one.',
        demo: [char('ku', 'ᜃᜓ'), char('bo', 'ᜊᜓ'), char('kubo', 'ᜃᜓᜊᜓ')],
        join: '+',
        items: [
          word('a-so', 'Aso means dog.', 'ᜀ', 'ᜐᜓ'),
          word('pu-so', 'Puso means heart.', 'ᜉᜓ', 'ᜐᜓ'),
          word('ku-bo', 'Kubo means hut.', 'ᜃᜓ', 'ᜊᜓ'),
          word('i-na', 'Ina means mother.', 'ᜁ', 'ᜈ'),
          word('ma-ta', 'Mata means eye.', 'ᜋ', 'ᜆ'),
          word('ba-ta', 'Bata means child.', 'ᜊ', 'ᜆ'),
        ],
      },
    ],
  },
]

// Lessons in path order; a lesson unlocks when the one before it is done.
export const ALL_LESSONS: Lesson[] = UNITS.flatMap((u) => u.lessons)

export const glyphOf = (item: Item) => item.parts.join('')
