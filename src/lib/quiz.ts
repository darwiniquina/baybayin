import { ALL_LESSONS, VIRAMA, glyphOf, type Item, type Lesson } from '../data/lessons.ts'

export type Question =
  | { kind: 'glyph-to-sound'; item: Item; options: string[]; answer: string }
  | { kind: 'sound-to-glyph'; item: Item; options: string[]; answer: string }
  | { kind: 'build'; item: Item; tiles: string[]; answer: string }
  // guide: faint outline to trace, for characters new in this lesson.
  // candidates: characters the drawing is told apart from.
  | { kind: 'draw'; item: Item; guide: boolean; candidates: string[]; answer: string }

export const QUESTIONS_PER_LESSON = 7
const MAX_OPTIONS = 4
const EXTRA_TILES = 2

export function shuffle<T>(list: T[], rand = Math.random): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

function earlierItems(lesson: Lesson): Item[] {
  const index = ALL_LESSONS.findIndex((l) => l.id === lesson.id)
  return ALL_LESSONS.slice(0, Math.max(index, 0)).flatMap((l) => l.items)
}

// Wrong answers come from this lesson first, then earlier lessons, so a
// 3-item lesson still gets enough choices and nothing is shown before it is taught.
function distractorPool(lesson: Lesson): Item[] {
  return [...lesson.items, ...earlierItems(lesson)]
}

function pickOptions(correct: string, candidates: string[], rand: () => number): string[] {
  const wrong = shuffle([...new Set(candidates)].filter((c) => c !== correct), rand)
  return shuffle([correct, ...wrong.slice(0, MAX_OPTIONS - 1)], rand)
}

function makeQuestion(item: Item, turn: number, lesson: Lesson, rand: () => number): Question {
  const pool = distractorPool(lesson)
  const kinds: Question['kind'][] = ['glyph-to-sound', 'sound-to-glyph']
  if (item.parts.length > 1) kinds.push('build')
  // The shape check cannot reliably tell the virama "+" from the o/u dot below.
  else if (!glyphOf(item).includes(VIRAMA)) kinds.push('draw')
  const kind = kinds[turn % kinds.length]

  if (kind === 'build') {
    const extra = shuffle(pool.flatMap((i) => i.parts).filter((p) => !item.parts.includes(p)), rand)
    const tiles = shuffle([...item.parts, ...new Set(extra)].slice(0, item.parts.length + EXTRA_TILES), rand)
    return { kind, item, tiles, answer: glyphOf(item) }
  }
  if (kind === 'draw') {
    const seenBefore = earlierItems(lesson).some((i) => glyphOf(i) === glyphOf(item))
    const candidates = pool.filter((i) => i.parts.length === 1).map(glyphOf)
    return { kind, item, guide: !seenBefore, candidates, answer: glyphOf(item) }
  }
  if (kind === 'glyph-to-sound') {
    return { kind, item, options: pickOptions(item.roman, pool.map((i) => i.roman), rand), answer: item.roman }
  }
  return { kind, item, options: pickOptions(glyphOf(item), pool.map(glyphOf), rand), answer: glyphOf(item) }
}

export function makeQuestions(lesson: Lesson, rand = Math.random): Question[] {
  const questions: Question[] = []
  let order: Item[] = []
  for (let turn = 0; turn < QUESTIONS_PER_LESSON; turn++) {
    // Cycle through every item before repeating any.
    if (order.length === 0) order = shuffle(lesson.items, rand)
    questions.push(makeQuestion(order.pop()!, turn, lesson, rand))
  }
  return questions
}
