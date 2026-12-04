import { Fragment, useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react'
import { AnimatePresence, motion, type TargetAndTransition, type Variants } from 'motion/react'
import { ALL_LESSONS, glyphOf, type Host, type Lesson } from '../data/lessons.ts'
import { makeQuestions, type Question } from '../lib/quiz.ts'
import { XP_PER_LESSON } from '../lib/progress.ts'
import { checkDrawing } from '../lib/drawing.ts'
import DrawPad from './DrawPad.tsx'
import Mascot, { type Mood } from './Mascot.tsx'
import { Celebration, ComboFlame, Confetti, CountUp, WinStar, type CelebrationKind } from './Rewards.tsx'

type Props = {
  lesson: Lesson
  onComplete: () => void
  onExit: () => void
}

type Phase = 'study' | 'quiz' | 'done'
type Result = 'correct' | 'wrong' | null

const PRAISE = ['Nice!', 'Great job!', 'Galing!', 'Correct!', 'Awesome!']
const CELEBRATIONS: CelebrationKind[] = ['confetti', 'host', 'stars', 'friends']
const SHAKE: TargetAndTransition = { x: [0, -10, 10, -8, 8, -4, 0], transition: { duration: 0.45 } }
const BOUNCE: TargetAndTransition = { scale: [1, 1.08, 0.97, 1], transition: { duration: 0.4 } }
const SPRING = { type: 'spring', stiffness: 300, damping: 18 } as const

// Lesson complete plays as one sequence: star, title, character, then the stat cards.
const SEQUENCE: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.35 } } }
const POP: Variants = {
  hidden: { opacity: 0, y: 24, scale: 0.8 },
  show: { opacity: 1, y: 0, scale: 1, transition: SPRING },
}

const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function LessonScreen({ lesson, onComplete, onExit }: Props) {
  const [phase, setPhase] = useState<Phase>('study')
  const [step, setStep] = useState(0) // study card shown
  const [queue, setQueue] = useState<Question[]>(() => makeQuestions(lesson))
  const [pos, setPos] = useState(0)
  const [picked, setPicked] = useState<string | null>(null) // multiple choice
  const [built, setBuilt] = useState<number[]>([]) // tile indexes, in order
  const [hasInk, setHasInk] = useState(false) // draw questions
  const [checking, setChecking] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [result, setResult] = useState<Result>(null)
  const [mistakes, setMistakes] = useState(0)
  const [combo, setCombo] = useState(0) // correct answers in a row
  const [celebration, setCelebration] = useState<CelebrationKind>('confetti')
  const startedAt = useRef(0)
  const [seconds, setSeconds] = useState(0)

  const question = queue[pos]
  const correctCount = queue.length - mistakes

  function currentAnswer(): string {
    if (question.kind === 'build') return built.map((i) => question.tiles[i]).join('')
    return picked ?? ''
  }

  async function check() {
    let ok = currentAnswer() === question.answer
    if (question.kind === 'draw') {
      setChecking(true)
      ok = await checkDrawing(canvasRef.current!, question.answer, question.candidates)
      setChecking(false)
    }
    if (ok) {
      // A different celebration each time, never the same twice in a row.
      const others = CELEBRATIONS.filter((c) => c !== celebration)
      setCelebration(others[Math.floor(Math.random() * others.length)])
    }
    setResult(ok ? 'correct' : 'wrong')
    setCombo(ok ? combo + 1 : 0)
    if (!ok) {
      // Missed questions come back at the end, like Duolingo.
      setQueue((q) => [...q, question])
      setMistakes((m) => m + 1)
    }
  }

  function start() {
    startedAt.current = Date.now()
    setPhase('quiz')
  }

  function next() {
    setPicked(null)
    setBuilt([])
    setHasInk(false)
    setResult(null)
    if (pos + 1 >= queue.length) {
      setSeconds(Math.round((Date.now() - startedAt.current) / 1000))
      setPhase('done')
    } else setPos(pos + 1)
  }

  if (phase === 'study') {
    const lastStep = lesson.items.length + 1 // idea card, one card per item, recap
    return (
      <div className="page lesson">
        <LessonTop onExit={onExit} value={step / lastStep} />
        <motion.main
          key={step}
          className="lesson-body study"
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        >
          <StudyCard lesson={lesson} step={step} />
        </motion.main>
        <LessonFoot>
          {step < lastStep ? (
            <button className="btn" onClick={() => setStep(step + 1)} autoFocus>
              Continue
            </button>
          ) : (
            <button className="btn" onClick={start} autoFocus>
              Start quiz
            </button>
          )}
        </LessonFoot>
      </div>
    )
  }

  if (phase === 'done') {
    const accuracy = Math.round((correctCount / queue.length) * 100)
    const last = ALL_LESSONS.at(-1)?.id === lesson.id
    return (
      <div className="page lesson">
        <motion.main className="lesson-body done" variants={SEQUENCE} initial="hidden" animate="show">
          <motion.div className="win-stage" variants={POP}>
            <Confetti />
            <WinStar />
          </motion.div>
          <motion.h2 variants={POP}>{last ? 'You can read Baybayin!' : 'Lesson complete!'}</motion.h2>
          <motion.div variants={POP}>
            <CheerOnArrival who={lesson.host} say={last ? 'Now try writing your name!' : 'Galing! Great job!'} />
          </motion.div>
          <motion.div className="done-stats" variants={SEQUENCE}>
            <motion.div className="stat" variants={POP}>
              <small>Total XP</small>
              <strong>
                <CountUp to={XP_PER_LESSON} delay={1.6} format={(n) => `+${n}`} />
              </strong>
            </motion.div>
            <motion.div className="stat green" variants={POP}>
              <small>{accuracy === 100 ? 'Perfect' : accuracy >= 80 ? 'Amazing' : 'Good'}</small>
              <strong>
                <CountUp to={accuracy} delay={1.9} format={(n) => `${n}%`} />
              </strong>
            </motion.div>
            <motion.div className="stat blue" variants={POP}>
              <small>Time</small>
              <strong>
                <CountUp to={seconds} delay={2.2} format={formatTime} />
              </strong>
            </motion.div>
          </motion.div>
        </motion.main>
        <LessonFoot>
          <button className="btn" onClick={onComplete}>
            Continue
          </button>
        </LessonFoot>
      </div>
    )
  }

  const canCheck =
    !checking && (question.kind === 'build' ? built.length > 0 : question.kind === 'draw' ? hasInk : picked !== null)

  return (
    <div className="page lesson">
      <LessonTop onExit={onExit} value={(pos + (result ? 1 : 0)) / queue.length} combo={combo} showCombo={result === 'correct' && combo >= 3} />
      <AnimatePresence>
        {result === 'correct' && <Celebration key={pos} kind={celebration} host={lesson.host} combo={combo} />}
      </AnimatePresence>
      <motion.main
        key={pos}
        className="lesson-body"
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        <QuestionView
          question={question}
          host={lesson.host}
          picked={picked}
          built={built}
          result={result}
          combo={combo}
          onPick={setPicked}
          onBuild={setBuilt}
          canvasRef={canvasRef}
          onInkChange={setHasInk}
        />
      </motion.main>
      <LessonFoot
        result={result}
        title={result === 'wrong' ? 'Not quite.' : PRAISE[pos % PRAISE.length]}
        detail={
          result === 'wrong' && (
            <span>
              Correct answer: <span className={question.kind === 'glyph-to-sound' ? '' : 'bay'}>{question.answer}</span>
              {question.kind !== 'glyph-to-sound' && ` (${question.item.roman})`}
            </span>
          )
        }
      >
        {result ? (
          <button className="btn" onClick={next} autoFocus>
            Continue
          </button>
        ) : (
          <button className="btn" onClick={check} disabled={!canCheck}>
            Check
          </button>
        )}
      </LessonFoot>
    </div>
  )
}

// Study cards: the lesson's idea (step 0), one card per new item, then a recap.
function StudyCard({ lesson, step }: { lesson: Lesson; step: number }) {
  if (step === 0) {
    return (
      <>
        <h2>{lesson.title}</h2>
        <div className="demo">
          {lesson.demo.map((item, i) => (
            <Fragment key={i}>
              {i > 0 && lesson.join && (
                <motion.span className="demo-join" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + i * 0.5 }}>
                  {lesson.join === '+' && i === lesson.demo.length - 1 ? '=' : lesson.join}
                </motion.span>
              )}
              <motion.div
                className="demo-item card3d"
                initial={{ opacity: 0, y: 16, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ ...SPRING, delay: 0.3 + i * 0.5 }}
              >
                <span className="bay">{glyphOf(item)}</span>
                <span>{item.roman}</span>
              </motion.div>
            </Fragment>
          ))}
        </div>
        <Speaker who={lesson.host} result={null} combo={0}>
          {lesson.tip}
        </Speaker>
      </>
    )
  }

  const item = lesson.items[step - 1]
  if (!item) {
    return (
      <>
        <h2>Quick recap</h2>
        <div className="intro-grid">
          {lesson.items.map((item, i) => (
            <motion.div
              key={item.roman}
              className="intro-card card3d"
              initial={{ opacity: 0, y: 16, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ ...SPRING, delay: 0.1 + i * 0.06 }}
            >
              <span className="bay intro-glyph">{glyphOf(item)}</span>
              <span>{item.roman}</span>
            </motion.div>
          ))}
        </div>
        <Mascot who={lesson.host} mood="happy" size={100} say="That's all of them. Ready to practice?" />
      </>
    )
  }

  return (
    <>
      <p className="study-label">
        New {item.sounds ? 'word' : 'letter'} · {step} of {lesson.items.length}
      </p>
      <div className="study-card card3d">
        {/* The glyph wipes in from the left, like it is being written. */}
        <motion.span
          className="bay study-glyph"
          initial={{ clipPath: 'inset(0 100% 0 0)' }}
          animate={{ clipPath: 'inset(0 0% 0 0)' }}
          transition={{ duration: 0.7, ease: 'easeInOut', delay: 0.15 }}
        >
          {glyphOf(item)}
        </motion.span>
        <motion.strong className="study-sound" initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...SPRING, delay: 0.9 }}>
          {item.roman}
        </motion.strong>
        {item.sounds && (
          <div className="syllables">
            {item.parts.map((part, i) => (
              <motion.span
                key={i}
                className="syllable"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...SPRING, delay: 1.1 + i * 0.25 }}
              >
                <span className="bay">{part}</span>
                <small>{item.sounds?.[i]}</small>
              </motion.span>
            ))}
          </div>
        )}
      </div>
      <Speaker who={lesson.host} result={null} combo={0}>
        {item.hint}
      </Speaker>
    </>
  )
}

// The host appears first, then celebrates, so the cheer is not spent while it is still hidden.
function CheerOnArrival({ who, say }: { who: Host; say: string }) {
  const [mood, setMood] = useState<Mood>('idle')
  useEffect(() => {
    const t = setTimeout(() => setMood('cheer'), 900)
    return () => clearTimeout(t)
  }, [])
  return <Mascot who={who} mood={mood} size={100} say={say} />
}

export function LessonTop({ onExit, value, combo = 0, showCombo = false }: { onExit: () => void; value: number; combo?: number; showCombo?: boolean }) {
  return (
    <header className="lesson-top">
      <button className="icon-btn" onClick={onExit} aria-label="Quit lesson">
        ✕
      </button>
      <div className="bar-wrap">
        <AnimatePresence>
          {showCombo && (
            <motion.span
              key={combo}
              className="combo-banner"
              initial={{ opacity: 0, y: 8, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
              transition={SPRING}
            >
              {combo} in a row!
            </motion.span>
          )}
        </AnimatePresence>
        <div className="bar" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
          <motion.div
            className={`bar-fill ${combo >= 3 ? 'hot' : ''}`}
            initial={false}
            animate={{ width: `${Math.max(value, 0.04) * 100}%` }}
            transition={{ type: 'spring', stiffness: 200, damping: 22 }}
          />
        </div>
      </div>
      <ComboFlame count={combo} />
    </header>
  )
}

// Bottom bar. After a check, a green or red sheet slides up behind the feedback.
export function LessonFoot({ result = null, title, detail, children }: { result?: Result; title?: ReactNode; detail?: ReactNode; children: ReactNode }) {
  return (
    <footer className={`lesson-foot ${result ?? ''}`} aria-live="polite">
      <AnimatePresence>
        {result && (
          <motion.div
            key={result}
            className="sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
          />
        )}
      </AnimatePresence>
      <div className="foot-inner">
        {result && (
          <motion.div className="feedback" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
            <motion.span
              className="feedback-icon"
              aria-hidden="true"
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 14, delay: 0.12 }}
            >
              {result === 'correct' ? '✓' : '✕'}
            </motion.span>
            <div>
              <strong>{title}</strong>
              {detail}
            </div>
          </motion.div>
        )}
        {children}
      </div>
    </footer>
  )
}

// The host says the prompt in a speech bubble, then reacts to the answer.
function Speaker({ who, result, combo, children }: { who: Host; result: Result; combo: number; children: ReactNode }) {
  const [talking, setTalking] = useState(true)
  useEffect(() => {
    const t = setTimeout(() => setTalking(false), 1300)
    return () => clearTimeout(t)
  }, [])
  let mood: Mood = talking ? 'talk' : 'idle'
  if (result === 'wrong') mood = 'sad'
  if (result === 'correct') mood = combo >= 3 ? 'cheer' : 'happy'
  return <Mascot who={who} mood={mood} size={120} say={children} />
}

type QuestionProps = {
  question: Question
  host: Host
  picked: string | null
  built: number[]
  result: Result
  combo: number
  onPick: (value: string) => void
  onBuild: (tiles: number[]) => void
  canvasRef: RefObject<HTMLCanvasElement | null>
  onInkChange: (hasInk: boolean) => void
}

function QuestionView({ question, host, picked, built, result, combo, onPick, onBuild, canvasRef, onInkChange }: QuestionProps) {
  const uid = useId() // scopes tile layoutIds to this question
  const locked = result !== null
  const reaction = result === 'wrong' ? SHAKE : result === 'correct' ? BOUNCE : {}

  if (question.kind === 'draw') {
    return (
      <>
        <h2>
          {question.guide ? 'Trace' : 'Draw'} <em>“{question.item.roman}”</em>
        </h2>
        <motion.div animate={reaction}>
          <DrawPad
            canvasRef={canvasRef}
            guide={question.guide ? question.answer : null}
            locked={locked}
            onInkChange={onInkChange}
          />
        </motion.div>
      </>
    )
  }

  if (question.kind === 'build') {
    const tileTransition = { type: 'spring', stiffness: 500, damping: 35 } as const
    return (
      <>
        <h2>Write this in Baybayin</h2>
        <Speaker who={host} result={result} combo={combo}>
          <span className="say-word">{question.item.roman}</span>
        </Speaker>
        <motion.div className={`answer-line ${result ?? ''}`} aria-label="Your answer" animate={reaction}>
          {built.map((tileIndex, i) => (
            <motion.button
              key={tileIndex}
              layoutId={`${uid}-${tileIndex}`}
              transition={tileTransition}
              className="tile card3d bay"
              disabled={locked}
              onClick={() => onBuild(built.filter((_, j) => j !== i))}
            >
              {question.tiles[tileIndex]}
            </motion.button>
          ))}
        </motion.div>
        <div className="tile-bank">
          {question.tiles.map((tile, i) =>
            built.includes(i) ? (
              // An empty slot keeps the bank from reflowing while the tile flies away.
              <span key={i} className="tile card3d ghost bay" aria-hidden="true">
                {tile}
              </span>
            ) : (
              <motion.button
                key={i}
                layoutId={`${uid}-${i}`}
                transition={tileTransition}
                className="tile card3d bay"
                disabled={locked}
                onClick={() => onBuild([...built, i])}
              >
                {tile}
              </motion.button>
            ),
          )}
        </div>
      </>
    )
  }

  const glyphOptions = question.kind === 'sound-to-glyph'
  return (
    <>
      <h2>{glyphOptions ? 'Which one is this?' : 'What sound is this?'}</h2>
      <Speaker who={host} result={result} combo={combo}>
        {glyphOptions ? (
          <span className="say-word">{question.item.roman}</span>
        ) : (
          <span className="bay say-glyph">{glyphOf(question.item)}</span>
        )}
      </Speaker>
      <div className={`options ${glyphOptions ? 'glyph-options' : ''}`}>
        {question.options.map((option) => {
          const mine = picked === option
          const state = mine && result ? result : mine ? 'selected' : ''
          return (
            <motion.button
              key={option}
              className={`option card3d ${state} ${glyphOptions ? 'bay' : ''}`}
              disabled={locked}
              aria-pressed={mine}
              onClick={() => onPick(option)}
              animate={mine ? reaction : {}}
            >
              {option}
            </motion.button>
          )
        })}
      </div>
    </>
  )
}
