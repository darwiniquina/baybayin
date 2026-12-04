import { useMemo, useRef, useState } from 'react'
import { AnimatePresence } from 'motion/react'
import { ALL_LESSONS, VIRAMA, glyphOf } from '../data/lessons.ts'
import { nameToBaybayin } from '../lib/name.ts'
import { checkDrawing } from '../lib/drawing.ts'
import DrawPad from './DrawPad.tsx'
import { LessonFoot, LessonTop } from './LessonScreen.tsx'
import Mascot from './Mascot.tsx'
import { Celebration, Confetti } from './Rewards.tsx'
import ShareName from './ShareName.tsx'

// The drawing is told apart from every single character the lessons teach.
const TAUGHT = [
  ...new Set(
    ALL_LESSONS.flatMap((l) => l.items)
      .filter((i) => i.parts.length === 1 && !glyphOf(i).includes(VIRAMA))
      .map(glyphOf),
  ),
]

export default function NameScreen({ onExit }: { onExit: () => void }) {
  const [name, setName] = useState('')
  const [step, setStep] = useState<number | null>(null) // null while typing the name
  const [hasInk, setHasInk] = useState(false)
  const [checking, setChecking] = useState(false)
  const [result, setResult] = useState<'correct' | 'wrong' | null>(null)
  const [attempt, setAttempt] = useState(0) // remounts the pad for a fresh try
  const [drawings, setDrawings] = useState<HTMLCanvasElement[]>([]) // the accepted drawing of each character
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const words = useMemo(() => nameToBaybayin(name), [name])
  const wordDrawings = useMemo(() => byWord(drawings, words.map((w) => w.length)), [drawings, words])
  const chars = words.flat()
  const written = words.map((w) => w.map((s) => s.glyph).join('')).join(' ')

  if (step === null) {
    return (
      <div className="page lesson">
        <LessonTop onExit={onExit} value={0} />
        <main className="lesson-body">
          <h2>Write your name in Baybayin</h2>
          <input
            className="name-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            aria-label="Your name"
            autoFocus
          />
          {chars.length > 0 && (
            <>
              <div className="bay prompt-glyph">{written}</div>
              <p className="muted">{words.map((w) => w.map((s) => s.roman).join(' · ')).join('  /  ')}</p>
            </>
          )}
          <p className="muted">
            Baybayin has no R, F, V, Z, C or J, so those letters become the closest sound: r→d, f→p, v→b, z→s, c→k or s, j→dy.
          </p>
        </main>
        <LessonFoot>
          <button className="btn" onClick={() => setStep(0)} disabled={chars.length === 0}>
            Practice
          </button>
        </LessonFoot>
      </div>
    )
  }

  if (step >= chars.length) {
    return (
      <div className="page lesson">
        <main className="lesson-body done">
          <div className="win-stage">
            <Confetti />
          </div>
          <h2>You wrote your name!</h2>
          <Mascot who="ba" mood="cheer" size={90} say="Maganda! Here it is, in your own hand." />
          <ShareName name={name} written={written} words={wordDrawings} />
        </main>
        <LessonFoot>
          <button className="link-btn" onClick={() => (setDrawings([]), setStep(0))}>
            Practice again
          </button>
          <button className="btn" onClick={onExit}>
            Done
          </button>
        </LessonFoot>
      </div>
    )
  }

  const char = chars[step]
  // The virama "+" cannot be checked by shape (see drawing.ts), so it is trace only.
  const checkable = !char.glyph.includes(VIRAMA)

  async function check() {
    let ok = true
    if (checkable) {
      setChecking(true)
      const candidates = TAUGHT.includes(char.glyph) ? TAUGHT : [...TAUGHT, char.glyph]
      ok = await checkDrawing(canvasRef.current!, char.glyph, candidates)
      setChecking(false)
    }
    setResult(ok ? 'correct' : 'wrong')
  }

  function retry() {
    setResult(null)
    setHasInk(false)
    setAttempt((a) => a + 1)
  }

  function next() {
    // Keep a copy of this drawing for the share image before the pad remounts.
    const pad = canvasRef.current!
    const copy = document.createElement('canvas')
    copy.width = pad.width
    copy.height = pad.height
    copy.getContext('2d')!.drawImage(pad, 0, 0)
    setDrawings((d) => Object.assign([...d], { [step!]: copy }))
    retry()
    setStep(step! + 1)
  }

  return (
    <div className="page lesson">
      <LessonTop onExit={onExit} value={step / chars.length} />
      <main className="lesson-body">
        <div className="bay name-progress" aria-label={`Character ${step + 1} of ${chars.length}`}>
          {chars.map((c, i) => (
            <span key={i} className={i === step ? 'current' : i < step ? 'past' : ''}>
              {c.glyph}
            </span>
          ))}
        </div>
        <h2>
          Trace <em>“{char.roman}”</em>
        </h2>
        <DrawPad
          key={`${step}-${attempt}`}
          canvasRef={canvasRef}
          guide={char.glyph}
          locked={result !== null}
          onInkChange={setHasInk}
        />
      </main>
      <AnimatePresence>{result === 'correct' && <Celebration key={step} kind="confetti" host="ba" combo={0} />}</AnimatePresence>
      <LessonFoot result={result} title={result === 'correct' ? 'Nice!' : 'Not quite. Try again.'}>
        {result === 'correct' ? (
          <button className="btn" onClick={next} autoFocus>
            Continue
          </button>
        ) : result === 'wrong' ? (
          <button className="btn" onClick={retry} autoFocus>
            Try again
          </button>
        ) : (
          <button className="btn" onClick={check} disabled={!hasInk || checking}>
            Check
          </button>
        )}
      </LessonFoot>
    </div>
  )
}

// Splits the drawings back into words, for word spacing in the share image.
function byWord(drawings: HTMLCanvasElement[], lengths: number[]): HTMLCanvasElement[][] {
  let i = 0
  return lengths.map((n) => drawings.slice(i, (i += n)).filter(Boolean))
}
