import { ALL_LESSONS } from '../data/lessons.ts'

export type Progress = {
  completed: string[]
  xp: number
}

const KEY = 'baybayin-progress'
export const XP_PER_LESSON = 10
export const EMPTY: Progress = { completed: [], xp: 0 }

export function loadProgress(): Progress {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return saved ? { completed: saved.completed ?? [], xp: saved.xp ?? 0 } : EMPTY
  } catch {
    return EMPTY // corrupted storage should not brick the app
  }
}

export function saveProgress(p: Progress) {
  localStorage.setItem(KEY, JSON.stringify(p))
}

export function isUnlocked(p: Progress, lessonId: string): boolean {
  const index = ALL_LESSONS.findIndex((l) => l.id === lessonId)
  return index === 0 || p.completed.includes(ALL_LESSONS[index - 1]?.id)
}

export function completeLesson(p: Progress, lessonId: string): Progress {
  return {
    completed: p.completed.includes(lessonId) ? p.completed : [...p.completed, lessonId],
    xp: p.xp + XP_PER_LESSON,
  }
}

export const courseDone = (p: Progress) => ALL_LESSONS.every((l) => p.completed.includes(l.id))

// Unlocked lesson the learner should do next, or null when the course is done.
export const nextLesson = (p: Progress) => ALL_LESSONS.find((l) => !p.completed.includes(l.id)) ?? null
