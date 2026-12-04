import { CONSONANTS, KUDLIT_I, KUDLIT_U, VIRAMA } from '../data/lessons.ts'

export type Syllable = { roman: string; glyph: string }

const VOWEL_GLYPHS: Record<string, string> = { a: 'ᜀ', e: 'ᜁ', i: 'ᜁ', o: 'ᜂ', u: 'ᜂ' }
const CONSONANT_GLYPHS = new Map(CONSONANTS)

// Letters Baybayin has no character for, swapped for the closest sound. Order matters.
const SWAPS: [RegExp, string][] = [
  [/ñ/g, 'ny'],
  [/ph/g, 'p'],
  [/ch/g, 'ts'],
  [/qu(?=[ei])/g, 'k'],
  [/c(?=[ei])/g, 's'],
  [/[cq]/g, 'k'],
  [/x/g, 'ks'],
  [/j/g, 'dy'],
  [/f/g, 'p'],
  [/v/g, 'b'],
  [/z/g, 's'],
  [/r/g, 'd'], // old Baybayin wrote r with da
]

function spell(word: string): string {
  let s = word.toLowerCase()
  for (const [from, to] of SWAPS) s = s.replace(from, to)
  // Drop accents (é -> e) and anything that is not a letter.
  return s.normalize('NFD').replace(/[^a-z]/g, '')
}

// One word into Baybayin characters: consonant + vowel share one character,
// a consonant with no vowel after it takes the virama.
function wordToSyllables(word: string): Syllable[] {
  const s = spell(word)
  const out: Syllable[] = []
  let i = 0
  while (i < s.length) {
    if (VOWEL_GLYPHS[s[i]]) {
      out.push({ roman: s[i], glyph: VOWEL_GLYPHS[s[i]] })
      i++
      continue
    }
    const consonant = s.startsWith('ng', i) ? 'ng' : s[i]
    const glyph = CONSONANT_GLYPHS.get(consonant)!
    i += consonant.length
    const vowel = s[i]
    if (vowel === 'a') out.push({ roman: consonant + vowel, glyph })
    else if (vowel === 'e' || vowel === 'i') out.push({ roman: consonant + vowel, glyph: glyph + KUDLIT_I })
    else if (vowel === 'o' || vowel === 'u') out.push({ roman: consonant + vowel, glyph: glyph + KUDLIT_U })
    else out.push({ roman: consonant, glyph: glyph + VIRAMA })
    if (VOWEL_GLYPHS[vowel]) i++
  }
  return out
}

// A full name, one list of characters per word.
export function nameToBaybayin(name: string): Syllable[][] {
  return name.split(/\s+/).map(wordToSyllables).filter((w) => w.length > 0)
}
