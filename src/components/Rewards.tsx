import { useEffect, useState } from 'react'
import { AnimatePresence, animate, motion, useReducedMotion } from 'motion/react'
import { HOST_NAMES, type Host } from '../data/lessons.ts'
import Mascot from './Mascot.tsx'

const CONFETTI_COLORS = ['#1f7a5c', '#f2b705', '#e8604c', '#4aa3df', '#9b6ad6', '#f6b8b0']

// One-shot confetti burst from the middle of its parent (which must be position: relative).
// reach: how far the farthest pieces fly, in pixels.
export function Confetti({ pieces = 36, reach = 200 }: { pieces?: number; reach?: number }) {
  // Random once per mount so the burst does not reshuffle on re-render.
  const [bits] = useState(() =>
    Array.from({ length: pieces }, (_, i) => {
      const angle = (i / pieces) * Math.PI * 2 + Math.random() * 0.4
      const dist = reach * (0.45 + Math.random() * 0.55)
      return {
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist * 0.7 - 60,
        spin: (Math.random() - 0.5) * 720,
        delay: Math.random() * 0.15,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        round: i % 3 === 0,
      }
    }),
  )
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          style={{ background: b.color, borderRadius: b.round ? '50%' : 2 }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.4 }}
          animate={{ x: b.x, y: [0, b.y, b.y + reach * 0.8], rotate: b.spin, opacity: [1, 1, 0], scale: 1 }}
          transition={{ duration: 1.8, delay: b.delay, ease: 'easeOut', times: [0, 0.45, 1] }}
        />
      ))}
    </div>
  )
}

// Win badge: a star that springs in over slowly turning rays, with twinkling sparkles.
export function WinStar({ size = 150 }: { size?: number }) {
  const rays = Array.from({ length: 12 }, (_, i) => i * 30)
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} aria-hidden="true" style={{ overflow: 'visible' }}>
      <motion.g
        style={{ originX: 0.5, originY: 0.5 }}
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1, rotate: 360 }}
        transition={{ opacity: { duration: 0.4 }, scale: { duration: 0.4 }, rotate: { duration: 24, repeat: Infinity, ease: 'linear' } }}
      >
        {rays.map((deg) => (
          <path key={deg} d="M100 100 L94 8 L106 8 Z" fill="#fde7a1" transform={`rotate(${deg} 100 100)`} />
        ))}
      </motion.g>
      <motion.g
        style={{ originX: 0.5, originY: 0.5 }}
        initial={{ scale: 0, rotate: -40 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 11, delay: 0.15 }}
      >
        <path
          d="M100 38 L117 74 L156 78 L127 104 L135 143 L100 123 L65 143 L73 104 L44 78 L83 74 Z"
          fill="#f2b705" stroke="#c98d00" strokeWidth="6" strokeLinejoin="round"
        />
        <path d="M100 52 L110 76 L136 80" fill="none" stroke="#fff3c4" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="88" cy="98" r="4.5" fill="#5a4100" />
        <circle cx="112" cy="98" r="4.5" fill="#5a4100" />
        <path d="M90 110 Q100 120 110 110" fill="none" stroke="#5a4100" strokeWidth="4" strokeLinecap="round" />
      </motion.g>
      {[[34, 40, 0.6], [168, 52, 1.1], [158, 160, 0.2], [40, 150, 1.5]].map(([x, y, delay]) => (
        <motion.path
          key={`${x}-${y}`}
          d={`M${x} ${y - 10} L${x + 3} ${y - 3} L${x + 10} ${y} L${x + 3} ${y + 3} L${x} ${y + 10} L${x - 3} ${y + 3} L${x - 10} ${y} L${x - 3} ${y - 3} Z`}
          fill="#f2b705"
          style={{ originX: 0.5, originY: 0.5 }}
          animate={{ scale: [0, 1, 0], rotate: [0, 90] }}
          transition={{ duration: 1.4, delay, repeat: Infinity, repeatDelay: 0.6 }}
        />
      ))}
    </svg>
  )
}

// In-lesson combo: a flickering flame with the run of correct answers.
export function ComboFlame({ count }: { count: number }) {
  return (
    <AnimatePresence>
      {count >= 2 && (
        <motion.span
          className="combo"
          title={`${count} correct in a row`}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 15 }}
        >
          <Flame size={26} />
          <motion.strong key={count} initial={{ scale: 1.8 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 12 }}>
            {count}
          </motion.strong>
          <span className="sr-only">correct in a row</span>
        </motion.span>
      )}
    </AnimatePresence>
  )
}

export function Flame({ size = 26 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 48" width={size} height={size * 1.2} aria-hidden="true" style={{ overflow: 'visible' }}>
      <motion.g
        style={{ originX: 0.5, originY: 1 }}
        animate={{ scaleY: [1, 1.1, 0.95, 1.05, 1], rotate: [0, -4, 3, -2, 0] }}
        transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
      >
        <path d="M20 2 C24 14 36 20 36 32 C36 41 29 47 20 47 C11 47 4 41 4 32 C4 24 10 20 12 12 C15 18 17 20 18 20 C18 14 18 8 20 2 Z" fill="#f26b1d" />
        <path d="M20 20 C23 28 29 31 29 37 C29 43 25 46 20 46 C15 46 11 43 11 37 C11 32 15 30 16 25 C18 28 19 29 20 29 Z" fill="#fbc02d" />
        <ellipse cx="20" cy="40" rx="4" ry="5" fill="#fff3c4" />
      </motion.g>
    </svg>
  )
}

// A number that counts up from 0, for the lesson-complete stat cards.
export function CountUp({ to, delay = 0, format = String }: { to: number; delay?: number; format?: (n: number) => string }) {
  const reduce = useReducedMotion()
  const [n, setN] = useState(reduce ? to : 0)
  useEffect(() => {
    if (reduce) return
    const controls = animate(0, to, { duration: 0.9, delay, ease: 'easeOut', onUpdate: (v) => setN(Math.round(v)) })
    return () => controls.stop()
  }, [to, delay, reduce])
  return <>{format(n)}</>
}

export type CelebrationKind = 'confetti' | 'host' | 'stars' | 'friends'

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)

// Celebrations size themselves to the screen when they start, so they fill a phone and a desktop alike.
function measureScreen() {
  const w = window.innerWidth
  const h = window.innerHeight
  return {
    w,
    h,
    reach: Math.hypot(w / 2, h * 0.58), // from the burst point (42% down) to the farthest corner
    character: clamp(Math.min(w, h) * 0.34, 110, 240), // pop-up character size
  }
}
type Screen = ReturnType<typeof measureScreen>

// Plays over the page on a correct answer. It never blocks taps, so Continue works at once.
// From 3 in a row confetti also rains over the screen, gold from 5.
// Every 3rd in a row (3, 6, 9) the streak flame takes over the screen instead of the usual celebration.
export function Celebration({ kind, host, combo }: { kind: CelebrationKind; host: Host; combo: number }) {
  const [screen] = useState(measureScreen)
  const milestone = combo >= 3 && combo % 3 === 0
  return (
    <motion.div className="celebrate" aria-hidden="true" exit={{ opacity: 0, transition: { duration: 0.2 } }}>
      {combo >= 3 && <ConfettiRain gold={combo >= 5} screen={screen} />}
      {milestone && <StreakBurst combo={combo} screen={screen} />}
      {!milestone && kind === 'confetti' && (
        <div className="celebrate-point">
          <Confetti pieces={Math.round(clamp(screen.w / 12, 36, 90))} reach={screen.reach} />
        </div>
      )}
      {!milestone && kind === 'stars' && <StarBurst screen={screen} />}
      {!milestone && kind === 'host' && <HostPopUp who={host} size={screen.character} />}
      {!milestone && kind === 'friends' && <FriendsCheer host={host} size={screen.character} />}
    </motion.div>
  )
}

function ConfettiRain({ gold, screen }: { gold: boolean; screen: Screen }) {
  const [bits] = useState(() =>
    Array.from({ length: Math.round((gold ? 70 : 40) * clamp(screen.w / 500, 1, 2.5)) }, (_, i) => ({
      left: Math.random() * 100,
      drift: (Math.random() - 0.5) * 120,
      spin: (Math.random() - 0.5) * 900,
      delay: Math.random() * 0.5,
      duration: 1.6 + Math.random() * 0.8,
      color: gold ? (i % 3 ? '#f2b705' : '#ffd84d') : CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      round: i % 4 === 0,
    })),
  )
  return (
    <>
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="rain-bit"
          style={{ left: `${b.left}%`, background: b.color, borderRadius: b.round ? '50%' : 2 }}
          initial={{ y: -20, x: 0, rotate: 0 }}
          animate={{ y: screen.h + 40, x: b.drift, rotate: b.spin }}
          transition={{ duration: b.duration, delay: b.delay, ease: 'easeIn' }}
        />
      ))}
    </>
  )
}

const STAR = 'M12 0 L15 8 L24 9 L17 15 L19 24 L12 19 L5 24 L7 15 L0 9 L9 8 Z'
const RAYS = Array.from({ length: 16 }, (_, i) => i * 22.5)

// Gold sunburst: rays flash across the whole screen while stars fly out to every edge.
function StarBurst({ screen }: { screen: Screen }) {
  const [stars] = useState(() => {
    const base = clamp(Math.min(screen.w, screen.h) * 0.08, 26, 56)
    return Array.from({ length: 24 }, (_, i) => {
      const angle = (i / 24) * Math.PI * 2 + Math.random() * 0.25
      // Alternate a near and a far ring so the whole screen fills, not just its edges.
      const dist = screen.reach * (i % 2 ? 0.35 + Math.random() * 0.25 : 0.7 + Math.random() * 0.3)
      return {
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        size: base * (0.7 + Math.random() * 0.6),
        spin: (Math.random() - 0.5) * 540,
        delay: Math.random() * 0.12,
      }
    })
  })
  const rays = screen.reach * 2
  return (
    <div className="celebrate-point">
      <motion.svg
        className="burst-rays"
        viewBox="0 0 200 200"
        width={rays}
        height={rays}
        style={{ marginLeft: -rays / 2, marginTop: -rays / 2 }}
        initial={{ opacity: 0, scale: 0.2, rotate: 0 }}
        animate={{ opacity: [0, 0.5, 0], scale: [0.2, 1, 1.1], rotate: 45 }}
        transition={{ duration: 1.4, ease: 'easeOut' }}
      >
        {RAYS.map((deg) => (
          <path key={deg} d="M100 100 L96 0 L104 0 Z" fill="#ffd84d" transform={`rotate(${deg} 100 100)`} />
        ))}
      </motion.svg>
      {[0, 0.15].map((delay) => (
        <motion.svg
          key={delay}
          className="burst-ring"
          viewBox="0 0 60 60"
          initial={{ scale: 0, opacity: 0.9 }}
          animate={{ scale: screen.reach / 30, opacity: 0 }}
          transition={{ duration: 0.8, delay, ease: 'easeOut' }}
        >
          {/* non-scaling stroke keeps the ring thin as it grows to the screen edge */}
          <circle cx="30" cy="30" r="27" fill="none" stroke="#f2b705" strokeWidth="6" vectorEffect="non-scaling-stroke" />
        </motion.svg>
      ))}
      {stars.map((s, i) => (
        <motion.svg
          key={i}
          className="burst-star"
          viewBox="0 0 24 24"
          width={s.size}
          height={s.size}
          style={{ marginLeft: -s.size / 2, marginTop: -s.size / 2 }}
          initial={{ x: 0, y: 0, scale: 0, rotate: 0 }}
          animate={{ x: s.x, y: s.y, scale: [0, 1.3, 1, 0], rotate: s.spin }}
          transition={{ duration: 1.3, ease: 'easeOut', delay: s.delay, scale: { duration: 1.3, times: [0, 0.25, 0.7, 1], delay: s.delay } }}
        >
          <path d={STAR} fill={i % 2 ? '#f2b705' : '#ffd84d'} stroke="#c98d00" strokeWidth="1.5" strokeLinejoin="round" />
        </motion.svg>
      ))}
    </div>
  )
}

// Springs up from the bottom edge, cheers, then ducks back down.
function HostPopUp({ who, size }: { who: Host; size: number }) {
  const hidden = size + 200 // below the footer and off the bottom edge
  return (
    <motion.div
      className="pop-host"
      initial={{ y: hidden }}
      animate={{ y: [hidden, -12, 0, 0, hidden] }}
      transition={{ duration: 2, times: [0, 0.16, 0.24, 0.8, 1], ease: 'easeInOut' }}
    >
      <Mascot who={who} mood="cheer" size={size} say="Galing!" />
    </motion.div>
  )
}

// The other two characters peek in from the side edges and wave.
function FriendsCheer({ host, size }: { host: Host; size: number }) {
  const friends = (Object.keys(HOST_NAMES) as Host[]).filter((h) => h !== host)
  return (
    <>
      {friends.map((who, i) => {
        const from = i === 0 ? '-110%' : '110%'
        return (
          <motion.div
            key={who}
            className={`peek ${i === 0 ? 'left' : 'right'}`}
            style={{ marginTop: -size / 2 }}
            initial={{ x: from, rotate: 0 }}
            animate={{ x: [from, '0%', '0%', from], rotate: i === 0 ? [0, 12, 12, 0] : [0, -12, -12, 0] }}
            transition={{ duration: 1.8, times: [0, 0.2, 0.8, 1], ease: 'easeInOut', delay: i * 0.12 }}
          >
            <Mascot who={who} mood="cheer" size={size} />
          </motion.div>
        )
      })}
    </>
  )
}

// A big flame bursts in with the streak count, then shrinks and flies into the combo counter at the top.
function StreakBurst({ combo, screen }: { combo: number; screen: Screen }) {
  const width = clamp(Math.min(screen.w, screen.h) * 0.3, 110, 220)
  const height = width * 1.2
  // Where the counter sits, relative to the burst point (42% down the screen).
  const [target] = useState(() => {
    const counter = document.querySelector('.combo')?.getBoundingClientRect()
    if (!counter) return { x: 0, y: -screen.h * 0.42 }
    return { x: counter.left + counter.width / 2 - screen.w / 2, y: counter.top + counter.height / 2 - screen.h * 0.42 }
  })
  const glow = screen.reach * 1.6
  return (
    <div className="celebrate-point">
      <motion.span
        className="streak-glow"
        style={{ width: glow, height: glow, marginLeft: -glow / 2, marginTop: -glow / 2 }}
        initial={{ opacity: 0, scale: 0.3 }}
        animate={{ opacity: [0, 0.75, 0.75, 0], scale: [0.3, 1, 1, 1.1] }}
        transition={{ duration: 1.9, times: [0, 0.2, 0.7, 1], ease: 'easeOut' }}
      />
      <motion.div
        className="streak-badge"
        style={{ width, height, marginLeft: -width / 2, marginTop: -height / 2 }}
        initial={{ scale: 0, x: 0, y: 0, rotate: -20 }}
        animate={{
          scale: [0, 1.2, 1, 1, 0.12],
          opacity: [1, 1, 1, 1, 0], // fades as it lands on the counter
          rotate: [-20, 8, 0, 0, 0],
          x: [0, 0, 0, 0, target.x],
          y: [0, 0, 0, 0, target.y],
        }}
        transition={{ duration: 2, times: [0, 0.18, 0.28, 0.72, 1], ease: 'easeInOut' }}
      >
        <Flame size={width} />
        <strong className="streak-count" style={{ fontSize: width * 0.3 }}>
          {combo}
        </strong>
      </motion.div>
      <motion.p
        className="streak-text"
        style={{ top: height / 2 + 12, fontSize: clamp(width * 0.18, 22, 36) }}
        initial={{ opacity: 0, y: 20, scale: 0.6 }}
        animate={{ opacity: [0, 1, 1, 0], y: [20, 0, 0, -10], scale: [0.6, 1.05, 1, 1] }}
        transition={{ duration: 1.8, times: [0, 0.2, 0.75, 1], delay: 0.15 }}
      >
        {combo >= 6 ? `${combo} in a row! On fire!` : `${combo} in a row!`}
      </motion.p>
    </div>
  )
}
