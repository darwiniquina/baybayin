import { useState } from 'react'
import { motion } from 'motion/react'
import { ALL_LESSONS, HOST_NAMES, type Host } from '../data/lessons.ts'
import { courseDone, type Progress } from '../lib/progress.ts'
import Mascot from './Mascot.tsx'

type Props = {
  progress: Progress
  onStart: () => void
  onName: () => void
}

const CAST: Host[] = ['tarsier', 'ba', 'carabao']

export default function WelcomeScreen({ progress, onStart, onName }: Props) {
  const [cheering, setCheering] = useState<Host | null>(null)
  const started = progress.completed.length > 0
  const done = courseDone(progress)

  function poke(who: Host) {
    setCheering(who)
    setTimeout(() => setCheering((c) => (c === who ? null : c)), 1400)
  }

  return (
    <div className="page welcome">
      <main className="welcome-body">
        <motion.p
          className="bay welcome-glyphs"
          aria-hidden="true"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          ᜊᜌ᜔ᜊᜌᜒᜈ᜔
        </motion.p>
        <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          Learn Baybayin in 10 minutes
        </motion.h1>
        <motion.p className="muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
          The old Filipino script, taught by three friends. {ALL_LESSONS.length} short lessons, no sign-up.
        </motion.p>

        <div className="cast">
          {CAST.map((who, i) => (
            <motion.button
              key={who}
              className="cast-member"
              aria-label={`Say hi to ${HOST_NAMES[who]}`}
              onClick={() => poke(who)}
              initial={{ opacity: 0, y: 60, scale: 0.6 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.3 + i * 0.15 }}
              whileHover={{ y: -6, transition: { duration: 0.15 } }}
              whileTap={{ scale: 0.92, transition: { duration: 0.1 } }}
            >
              <Mascot who={who} size={who === 'ba' ? 140 : 124} mood={cheering === who ? 'cheer' : 'idle'} />
              <span>{HOST_NAMES[who]}</span>
            </motion.button>
          ))}
        </div>
      </main>

      <motion.footer
        className="welcome-foot"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
      >
        <button className="btn primary" onClick={onStart}>
          {done ? 'Review lessons' : started ? 'Continue' : 'Start learning'}
        </button>
        <button className="btn secondary" onClick={onName}>
          Write your name
        </button>
        <p className="made-by">
          Made by{' '}
          <a href="https://darwiniquina.com" target="_blank" rel="noopener">
            darwiniquina.com
          </a>
        </p>
      </motion.footer>
    </div>
  )
}
