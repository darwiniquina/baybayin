import { useState, type ReactElement, type ReactNode } from 'react'
import { motion, type TargetAndTransition, type Transition } from 'motion/react'
import type { Host } from '../data/lessons.ts'

export type Mood = 'idle' | 'talk' | 'happy' | 'sad' | 'cheer'

type Props = {
  who?: Host
  mood?: Mood
  size?: number
  say?: ReactNode // speech bubble content
}

const INK = '#24312c'
const BLUSH = '#ff9f9a'
const TONGUE = '#ff7b8a'
const DEPTH = 4 // how far the darker underside shows below each shape
const LOOP: Transition = { repeat: Infinity, ease: 'easeInOut' }

// Whole-body motion per mood, with squash and stretch. idle and talk loop; the others play once.
const BREATHE: TargetAndTransition = {
  scaleY: [1, 1.03, 1], scaleX: [1, 0.985, 1], transition: { ...LOOP, duration: 2.2 },
}
const BODY: Record<Mood, TargetAndTransition> = {
  idle: BREATHE,
  talk: BREATHE,
  happy: {
    y: [0, 0, -14, 0, 0], scaleY: [1, 0.86, 1.1, 0.92, 1], scaleX: [1, 1.1, 0.93, 1.06, 1],
    transition: { duration: 0.6, times: [0, 0.15, 0.45, 0.75, 1] },
  },
  sad: { y: [0, 3, 2], scaleY: [1, 0.9, 0.94], scaleX: [1, 1.06, 1.04], rotate: [0, -3, -2], transition: { duration: 0.6 } },
  cheer: {
    y: [0, 0, -24, 0, 0, -20, 0],
    scaleY: [1, 0.84, 1.14, 0.9, 0.86, 1.12, 1],
    scaleX: [1, 1.12, 0.9, 1.08, 1.1, 0.92, 1],
    rotate: [0, 0, -6, 0, 0, 6, 0],
    transition: { duration: 1.2, delay: 0.15 },
  },
}

// How far arms are raised, in degrees (negative is lowered).
const ARMS: Record<Mood, TargetAndTransition> = {
  idle: { rotate: [10, 18, 10], transition: { ...LOOP, duration: 2.2 } },
  talk: { rotate: [10, 30, 10, 26, 10], transition: { duration: 1.2 } },
  happy: { rotate: 40, transition: { type: 'spring', stiffness: 300, damping: 12 } },
  sad: { rotate: -45, transition: { duration: 0.4 } },
  cheer: { rotate: [20, 80, 50, 80, 60], transition: { duration: 1.2, delay: 0.15 } },
}
function mirror(t: TargetAndTransition): TargetAndTransition {
  const r = t.rotate
  return { ...t, rotate: Array.isArray(r) ? r.map((v) => -Number(v)) : -Number(r) }
}

// Flat shapes with a darker underside, for the chunky game look.
function SolidPath({ d, fill, shade }: { d: string; fill: string; shade: string }) {
  return (
    <>
      <path d={d} fill={shade} transform={`translate(0 ${DEPTH})`} />
      <path d={d} fill={fill} />
    </>
  )
}
function SolidEllipse({ cx, cy, rx, ry, fill, shade }: { cx: number; cy: number; rx: number; ry: number; fill: string; shade: string }) {
  return (
    <>
      <ellipse cx={cx} cy={cy + DEPTH} rx={rx} ry={ry} fill={shade} />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} />
    </>
  )
}
function Shine({ cx, cy }: { cx: number; cy: number }) {
  return <ellipse cx={cx} cy={cy} rx="7" ry="4" fill="#fff" opacity="0.35" transform={`rotate(-35 ${cx} ${cy})`} />
}

function Mouth({ mood, x, y }: { mood: Mood; x: number; y: number }) {
  if (mood === 'talk') {
    return (
      <motion.ellipse
        cx={x} cy={y + 3} rx="6" ry="5" fill={INK}
        style={{ originY: 0.5 }}
        animate={{ scaleY: [0.3, 1, 0.4, 0.9, 0.3, 1, 0.3] }}
        transition={{ duration: 1.2 }}
      />
    )
  }
  if (mood === 'happy' || mood === 'cheer') {
    const w = mood === 'cheer' ? 11 : 9
    const h = mood === 'cheer' ? 16 : 13
    return (
      <g>
        <path d={`M${x - w} ${y} Q${x} ${y + h} ${x + w} ${y} Z`} fill={INK} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <ellipse cx={x} cy={y + h / 2 - 0.5} rx={w / 2.2} ry={h / 7} fill={TONGUE} />
      </g>
    )
  }
  const d = mood === 'sad' ? `M${x - 7} ${y + 6} Q${x} ${y} ${x + 7} ${y + 6}` : `M${x - 7} ${y + 1} Q${x} ${y + 7} ${x + 7} ${y + 1}`
  return <path d={d} fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
}

function Blink({ children }: { children: ReactNode }) {
  // Each character blinks on its own rhythm, so a group never blinks in unison.
  const [offset] = useState(() => Math.random() * 3)
  return (
    <motion.g
      style={{ originY: 0.5 }}
      animate={{ scaleY: [1, 1, 0.1, 1] }}
      transition={{ duration: 0.25, times: [0, 0.4, 0.6, 1], repeat: Infinity, repeatDelay: 3.2, delay: offset }}
    >
      {children}
    </motion.g>
  )
}

type EyeProps = { mood: Mood; y: number; gap: number; r: number; brow: string; iris?: string; ring?: string }

// Big round eyes: closed arcs when cheering, droopy brows and lowered pupils when sad.
function Eyes({ mood, y, gap, r, brow, iris, ring }: EyeProps) {
  const xs = [60 - gap, 60 + gap]
  if (mood === 'cheer') {
    return (
      <path
        d={xs.map((x) => `M${x - r} ${y + 2} Q${x} ${y - r} ${x + r} ${y + 2}`).join(' ')}
        fill="none" stroke={INK} strokeWidth={r * 0.55} strokeLinecap="round"
      />
    )
  }
  const pupil = iris ? r * 0.62 : r * 0.58
  const drop = mood === 'sad' ? r * 0.3 : r * 0.08
  return (
    <>
      {mood === 'sad' && (
        <path
          d={xs.map((x, i) => {
            const out = i === 0 ? -1 : 1
            return `M${x + out * r} ${y - r - 2} L${x - out * r * 0.5} ${y - r - 7}`
          }).join(' ')}
          stroke={brow} strokeWidth="5" strokeLinecap="round"
        />
      )}
      <Blink>
        {xs.map((x, i) => {
          const px = x + (i === 0 ? 1 : -1) * r * 0.12 // pupils lean in, which reads as friendly
          return (
            <g key={x}>
              {ring && <circle cx={x} cy={y} r={r + 2.5} fill={ring} />}
              <circle cx={x} cy={y} r={r} fill={iris ?? '#fff'} />
              <circle cx={px} cy={y + drop} r={pupil} fill={INK} />
              <circle cx={px + pupil * 0.35} cy={y + drop - pupil * 0.4} r={pupil * 0.38} fill="#fff" />
            </g>
          )
        })}
      </Blink>
    </>
  )
}

// A living ᜊ (ba): the letter's loop is the body, the face sits inside it.
const BA_SHAPE = 'M60 86 C52 100 22 102 20 72 C18 42 38 24 62 24 C88 24 102 42 100 66 C98 94 70 102 60 86 Z'
function Ba({ mood }: { mood: Mood }) {
  const GREEN = '#22b573'
  const SHADE = '#17905a'
  return (
    <>
      <SolidEllipse cx={45} cy={104} rx={11} ry={6} fill={SHADE} shade="#0f6e44" />
      <SolidEllipse cx={75} cy={104} rx={11} ry={6} fill={SHADE} shade="#0f6e44" />
      <motion.g style={{ originX: 1, originY: 0.5 }} animate={ARMS[mood]}>
        <SolidEllipse cx={14} cy={70} rx={10} ry={6.5} fill={GREEN} shade={SHADE} />
      </motion.g>
      <motion.g style={{ originX: 0, originY: 0.5 }} animate={mirror(ARMS[mood])}>
        <SolidEllipse cx={106} cy={70} rx={10} ry={6.5} fill={GREEN} shade={SHADE} />
      </motion.g>
      <SolidPath d={BA_SHAPE} fill={GREEN} shade={SHADE} />
      {/* The face: the same ᜊ shape, smaller and lighter, so the letter reads as a thick outline. */}
      <path d={BA_SHAPE} fill="#c9f2dc" transform="translate(60 64) scale(0.74) translate(-60 -62)" />
      <Shine cx={36} cy={40} />
      <ellipse cx="38" cy="70" rx="6" ry="3.5" fill={BLUSH} />
      <ellipse cx="82" cy="70" rx="6" ry="3.5" fill={BLUSH} />
      <Eyes mood={mood} y={56} gap={13} r={10} brow={SHADE} />
      <Mouth mood={mood} x={60} y={71} />
    </>
  )
}

// Philippine tarsier: huge amber eyes, big ears, long arms, curly tail.
function Tarsier({ mood }: { mood: Mood }) {
  const FUR = '#c4915f'
  const SHADE = '#9c6b3f'
  const DARK = '#7d5330'
  const LIGHT = '#f3dfc4'
  const idle = mood === 'idle' || mood === 'talk'
  return (
    <>
      <motion.g
        style={{ originX: 0, originY: 1 }}
        animate={{ rotate: mood === 'sad' ? 10 : [0, -8, 0] }}
        transition={mood === 'sad' ? { duration: 0.4 } : { ...LOOP, duration: 1.8 }}
      >
        <path d="M74 100 C100 104 112 86 104 70" fill="none" stroke={SHADE} strokeWidth="7" strokeLinecap="round" />
        <SolidEllipse cx={103} cy={66} rx={6} ry={8} fill={FUR} shade={SHADE} />
      </motion.g>
      <SolidEllipse cx={48} cy={106} rx={10} ry={5.5} fill={SHADE} shade={DARK} />
      <SolidEllipse cx={72} cy={106} rx={10} ry={5.5} fill={SHADE} shade={DARK} />
      <SolidEllipse cx={60} cy={92} rx={21} ry={16} fill={FUR} shade={SHADE} />
      <ellipse cx="60" cy="95" rx="12" ry="10" fill={LIGHT} />
      {/* Long arms; shoulders are the inner top corners. */}
      <motion.g style={{ originX: 1, originY: 0 }} animate={ARMS[mood]}>
        <path d="M46 86 L32 98" stroke={SHADE} strokeWidth="8" strokeLinecap="round" />
        <circle cx="30" cy="100" r="5.5" fill={FUR} />
      </motion.g>
      <motion.g style={{ originX: 0, originY: 0 }} animate={mirror(ARMS[mood])}>
        <path d="M74 86 L88 98" stroke={SHADE} strokeWidth="8" strokeLinecap="round" />
        <circle cx="90" cy="100" r="5.5" fill={FUR} />
      </motion.g>

      {/* The head tilts while idle, like a curious tarsier. */}
      <motion.g
        style={{ originX: 0.5, originY: 1 }}
        animate={idle ? { rotate: [0, -6, -6, 5, 5, 0] } : { rotate: 0 }}
        transition={idle ? { ...LOOP, duration: 6 } : { duration: 0.3 }}
      >
        {[-1, 1].map((side) => {
          const cx = 60 + side * 31
          return (
            <motion.g
              key={side}
              style={{ originX: side < 0 ? 1 : 0, originY: 1 }}
              animate={mood === 'sad' ? { rotate: side * 28 } : { rotate: [0, 0, side * -14, 0] }}
              transition={mood === 'sad' ? { duration: 0.4 } : { duration: 0.5, repeat: Infinity, repeatDelay: side < 0 ? 2.6 : 3.4 }}
            >
              <g transform={`rotate(${side * 25} ${cx} 26)`}>
                <SolidEllipse cx={cx} cy={26} rx={15} ry={18} fill={FUR} shade={SHADE} />
                <ellipse cx={cx} cy={28} rx={8.5} ry={11} fill="#f2a68f" />
              </g>
            </motion.g>
          )
        })}
        <SolidEllipse cx={60} cy={54} rx={34} ry={32} fill={FUR} shade={SHADE} />
        <ellipse cx="60" cy="62" rx="27" ry="22" fill={LIGHT} />
        <Shine cx={36} cy={34} />
        <ellipse cx="36" cy="72" rx="5" ry="3" fill={BLUSH} />
        <ellipse cx="84" cy="72" rx="5" ry="3" fill={BLUSH} />
        <Eyes mood={mood} y={53} gap={14} r={13} brow={DARK} iris="#ffb42e" ring={SHADE} />
        <ellipse cx="60" cy="68" rx="3" ry="2" fill={INK} />
        <Mouth mood={mood} x={60} y={74} />
      </motion.g>
    </>
  )
}

// Carabao (water buffalo): wide crescent horns, soft muzzle, swishing tail.
function Carabao({ mood }: { mood: Mood }) {
  const HIDE = '#7f90a3'
  const SHADE = '#5f6f82'
  const MUZZLE = '#d6dee6'
  return (
    <>
      <motion.g
        style={{ originX: 0, originY: 0 }}
        animate={{ rotate: mood === 'sad' ? 20 : [-10, 14, -10] }}
        transition={mood === 'sad' ? { duration: 0.4 } : { ...LOOP, duration: 1.6 }}
      >
        <path d="M88 90 Q100 96 101 104" fill="none" stroke={SHADE} strokeWidth="5" strokeLinecap="round" />
        <SolidEllipse cx={101} cy={107} rx={4.5} ry={6} fill={SHADE} shade="#46525f" />
      </motion.g>
      <SolidEllipse cx={60} cy={92} rx={33} ry={15} fill={HIDE} shade={SHADE} />
      {[44, 76].map((x) => (
        <g key={x}>
          <SolidPath d={`M${x - 7} 96 h14 v10 a4 4 0 0 1 -4 4 h-6 a4 4 0 0 1 -4 -4 Z`} fill={HIDE} shade={SHADE} />
          <rect x={x - 7} y="104" width="14" height="6" rx="3" fill="#46525f" />
        </g>
      ))}

      <SolidPath d="M44 30 C30 22 14 26 8 12 C4 30 20 44 44 41 Z" fill="#f6ead2" shade="#d8c49c" />
      <SolidPath d="M76 30 C90 22 106 26 112 12 C116 30 100 44 76 41 Z" fill="#f6ead2" shade="#d8c49c" />
      {[-1, 1].map((side) => (
        <motion.g
          key={side}
          style={{ originX: side < 0 ? 1 : 0, originY: 0.5 }}
          animate={mood === 'sad' ? { rotate: side * -30 } : { rotate: [0, 0, side * 18, 0] }}
          transition={mood === 'sad' ? { duration: 0.4 } : { duration: 0.4, repeat: Infinity, repeatDelay: side < 0 ? 3 : 4.1 }}
        >
          <SolidEllipse cx={60 + side * 32} cy={46} rx={12} ry={7} fill={HIDE} shade={SHADE} />
          <ellipse cx={60 + side * 33} cy={46} rx={6.5} ry={3.5} fill="#f4b0a0" />
        </motion.g>
      ))}
      <SolidEllipse cx={60} cy={54} rx={28} ry={26} fill={HIDE} shade={SHADE} />
      <path d="M48 32 Q54 22 60 30 Q66 22 72 32 Q60 38 48 32 Z" fill={SHADE} />
      <Shine cx={42} cy={38} />
      <ellipse cx="38" cy="62" rx="5" ry="3" fill={BLUSH} />
      <ellipse cx="82" cy="62" rx="5" ry="3" fill={BLUSH} />
      <Eyes mood={mood} y={47} gap={13} r={9} brow={SHADE} />
      <SolidEllipse cx={60} cy={70} rx={20} ry={13} fill={MUZZLE} shade="#b4c0cc" />
      <ellipse cx="52" cy="66" rx="2.6" ry="3.4" fill={SHADE} />
      <ellipse cx="68" cy="66" rx="2.6" ry="3.4" fill={SHADE} />
      <Mouth mood={mood} x={60} y={73} />
    </>
  )
}

const CHARACTERS: Record<Host, (p: { mood: Mood }) => ReactElement> = { ba: Ba, tarsier: Tarsier, carabao: Carabao }

export default function Mascot({ who = 'ba', mood = 'idle', size = 96, say }: Props) {
  const Character = CHARACTERS[who]
  return (
    <div className="mascot">
      <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true">
        <motion.g key={mood} animate={BODY[mood]} style={{ originX: 0.5, originY: 1 }}>
          <Character mood={mood} />
        </motion.g>
      </svg>
      {say && (
        <motion.div className="bubble" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 18 }}>
          {say}
        </motion.div>
      )}
    </div>
  )
}
