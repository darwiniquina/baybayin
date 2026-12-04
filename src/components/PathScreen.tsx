import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { ALL_LESSONS, UNITS, glyphOf, type Host } from '../data/lessons.ts'
import { courseDone, isUnlocked, nextLesson, type Progress } from '../lib/progress.ts'
import Mascot from './Mascot.tsx'

type Props = {
  progress: Progress
  onStart: (lessonId: string) => void
  onName: () => void
  onHome: () => void
}

// Sideways offset of each node, in path order, so the path winds down the page.
const WIND = [0, -55, -80, -55, 0, 55, 80, 55]
const offsetAt = (index: number) => WIND[index % WIND.length]

function greeting(progress: Progress): string {
  if (progress.completed.length === 0) return "Kumusta! I'm a living ᜊ. Tap the first lesson!"
  if (courseDone(progress)) return 'You did it! Now write your name in Baybayin.'
  return 'Nice! Your next lesson is ready.'
}

export default function PathScreen({ progress, onStart, onName, onHome }: Props) {
  const finished = courseDone(progress)
  const current = nextLesson(progress)
  const finaleOffset = offsetAt(ALL_LESSONS.length)

  return (
    <div className="page">
      <header className="topbar">
        <button className="icon-btn" onClick={onHome} aria-label="Back to menu">
          ←
        </button>
        <h1 className="brand">
          <span className="bay">ᜊᜌ᜔ᜊᜌᜒᜈ᜔</span> Baybayin
        </h1>
        <div className="stats" title="Total XP">
          <span aria-hidden="true">★</span> {progress.xp} XP
        </div>
      </header>

      <main className="path">
        <div className="path-hello">
          <Mascot who="ba" mood={finished ? 'cheer' : 'idle'} size={90} say={greeting(progress)} />
        </div>
        {UNITS.map((unit, u) => (
          <section key={unit.title} className="unit">
            <div className="unit-head">
              <small>Unit {u + 1}</small>
              <h2>{unit.title}</h2>
              <p>{unit.description}</p>
            </div>
            <ol className="lessons">
              {unit.lessons.map((lesson) => {
                const index = ALL_LESSONS.indexOf(lesson)
                const done = progress.completed.includes(lesson.id)
                const open = isUnlocked(progress, lesson.id)
                const isCurrent = current?.id === lesson.id
                return (
                  <li key={lesson.id} style={{ transform: `translateX(${offsetAt(index)}px)` }}>
                    {isCurrent && <StartTip />}
                    <PopIn delay={0.1 + index * 0.08}>
                      <button
                        className={`node ${done ? 'done' : open ? '' : 'locked'}`}
                        disabled={!open}
                        onClick={() => onStart(lesson.id)}
                        aria-label={`${lesson.title}${done ? ' (completed)' : open ? '' : ' (locked)'}`}
                      >
                        {isCurrent && <Ring />}
                        <span className="bay" aria-hidden="true">
                          {done ? '✓' : glyphOf(lesson.items[0])}
                        </span>
                      </button>
                    </PopIn>
                    <span className="node-label" aria-hidden="true">{lesson.title}</span>
                    {isCurrent && lesson.host !== 'ba' && <Buddy who={lesson.host} offset={offsetAt(index)} />}
                  </li>
                )
              })}
            </ol>
          </section>
        ))}

        <ol className="lessons" aria-label="Finale">
          <li style={{ transform: `translateX(${finaleOffset}px)` }}>
            {finished && <StartTip />}
            <PopIn delay={0.1 + ALL_LESSONS.length * 0.08}>
              <button className="node finale" onClick={onName} aria-label="Finale: write your name in Baybayin">
                {finished && <Ring />}
                <span className="bay" aria-hidden="true">ᜉ</span>
              </button>
            </PopIn>
            <span className="node-label" aria-hidden="true">Finale: write your name</span>
            {finished && <Buddy who="tarsier" offset={finaleOffset} />}
          </li>
        </ol>
      </main>
    </div>
  )
}

// Entrance pop on a wrapper, so the button keeps its CSS press-down transform.
function PopIn({ delay, children }: { delay: number; children: ReactNode }) {
  return (
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 18, delay }}
    >
      {children}
    </motion.div>
  )
}

function StartTip() {
  return (
    <motion.span
      className="start-tip"
      style={{ x: '-50%' }}
      animate={{ y: [0, -6, 0] }}
      transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
    >
      Start
    </motion.span>
  )
}

// A soft ring that pulses around the lesson to do next.
function Ring() {
  return (
    <motion.span
      className="node-ring"
      aria-hidden="true"
      animate={{ scale: [1, 1.08, 1], opacity: [1, 0.6, 1] }}
      transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
    />
  )
}

// The lesson's host stands beside the current node, on the side with more room.
function Buddy({ who, offset }: { who: Host; offset: number }) {
  const side = offset <= 0 ? { left: 'calc(50% + 62px)' } : { right: 'calc(50% + 62px)' }
  return (
    <motion.div
      className="node-buddy"
      style={side}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.6 }}
    >
      <Mascot who={who} size={96} />
    </motion.div>
  )
}
