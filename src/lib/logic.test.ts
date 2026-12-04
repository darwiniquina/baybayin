import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ALL_LESSONS, glyphOf } from '../data/lessons.ts'
import { makeQuestions, QUESTIONS_PER_LESSON } from './quiz.ts'
import { EMPTY, completeLesson, courseDone, isUnlocked, nextLesson } from './progress.ts'

test('every glyph is Baybayin Unicode and every roman label is unique per lesson', () => {
  for (const lesson of ALL_LESSONS) {
    const romans = lesson.items.map((i) => i.roman)
    assert.equal(new Set(romans).size, romans.length, lesson.id)
    for (const item of lesson.items) {
      for (const ch of glyphOf(item)) {
        const code = ch.codePointAt(0)!
        assert.ok(code >= 0x1700 && code <= 0x1714, `${item.roman}: U+${code.toString(16)}`)
      }
    }
  }
})

test('every lesson builds valid questions', () => {
  for (const lesson of ALL_LESSONS) {
    const questions = makeQuestions(lesson)
    assert.equal(questions.length, QUESTIONS_PER_LESSON)
    for (const q of questions) {
      if (q.kind === 'build') {
        // The answer must be buildable from the tiles.
        for (const part of q.item.parts) assert.ok(q.tiles.includes(part), `${lesson.id}: ${q.item.roman}`)
      } else if (q.kind === 'draw') {
        assert.equal(q.item.parts.length, 1, 'only single characters are drawn')
        assert.ok(!q.answer.includes('᜔'), 'virama characters are not drawn')
        assert.ok(q.candidates.includes(q.answer), lesson.id)
        // Every drawn character is new in its lesson, so it is traced.
        assert.ok(q.guide, lesson.id)
      } else {
        assert.ok(q.options.includes(q.answer), lesson.id)
        assert.equal(new Set(q.options).size, q.options.length, `${lesson.id}: duplicate options`)
        assert.ok(q.options.length >= 3, `${lesson.id}: too few options`)
      }
    }
  }
})

test('lessons unlock in order', () => {
  const [first, second, third] = ALL_LESSONS
  assert.ok(isUnlocked(EMPTY, first.id))
  assert.ok(!isUnlocked(EMPTY, second.id))
  const p = completeLesson(EMPTY, first.id)
  assert.ok(isUnlocked(p, second.id))
  assert.ok(!isUnlocked(p, third.id))
})

test('completing every lesson finishes the course, without duplicate ids', () => {
  let p = EMPTY
  for (const lesson of ALL_LESSONS) {
    assert.equal(nextLesson(p)?.id, lesson.id)
    p = completeLesson(p, lesson.id)
  }
  assert.ok(courseDone(p))
  assert.equal(nextLesson(p), null)
  assert.deepEqual(completeLesson(p, ALL_LESSONS[0].id).completed, p.completed)
  assert.equal(p.xp, ALL_LESSONS.length * 10)
})
