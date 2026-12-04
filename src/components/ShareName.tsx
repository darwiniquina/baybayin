import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { SITE_URL, drawNameCard } from '../lib/nameCard.ts'
import Mascot from './Mascot.tsx'

const FILE_NAME = 'my-name-in-baybayin.png'
const SHARE_TEXT = 'I wrote my name in Baybayin!'

// Preview of the handwritten name picture, with share, copy and download buttons.
export default function ShareName({ name, written, words }: { name: string; written: string; words: HTMLCanvasElement[][] }) {
  const castRef = useRef<HTMLDivElement>(null)
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null)
  const [failed, setFailed] = useState(false)
  const [note, setNote] = useState('') // short feedback after a button

  useEffect(() => {
    let cancelled = false
    let url = ''
    // Let the hidden characters settle into their pose before copying them.
    const t = setTimeout(async () => {
      try {
        const mascot = castRef.current!.querySelector('svg')!
        const blob = await drawNameCard({ name, written, words, mascot })
        if (cancelled) return
        url = URL.createObjectURL(blob)
        setImage({ blob, url })
      } catch {
        if (!cancelled) setFailed(true)
      }
    }, 150)
    return () => {
      cancelled = true
      clearTimeout(t)
      if (url) URL.revokeObjectURL(url)
    }
  }, [words, name, written])

  const file = image && new File([image.blob], FILE_NAME, { type: 'image/png' })
  const canShare = !!file && !!navigator.canShare?.({ files: [file] })
  const canCopyImage = typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write

  function flash(text: string) {
    setNote(text)
    setTimeout(() => setNote((n) => (n === text ? '' : n)), 2200)
  }

  async function share() {
    try {
      await navigator.share({ files: [file!], title: 'My name in Baybayin', text: `${SHARE_TEXT} https://${SITE_URL}` })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') flash("Couldn't open sharing. Try Download.")
    }
  }

  async function copyImage() {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': image!.blob })])
      flash('Image copied!')
    } catch {
      flash("Couldn't copy. Try Download.")
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${SHARE_TEXT} Try it: https://${SITE_URL}`)
      flash('Link copied!')
    } catch {
      flash("Couldn't copy the link.")
    }
  }

  return (
    <section className="share" aria-label="Your name picture">
      {/* A still copy of Ba for the image, kept off screen. */}
      <div ref={castRef} className="share-cast" aria-hidden="true">
        <MotionConfig reducedMotion="always">
          <Mascot who="ba" mood="happy" size={240} />
        </MotionConfig>
      </div>

      {image ? (
        <motion.img
          className="share-preview"
          src={image.url}
          alt={`${name}, handwritten in Baybayin`}
          initial={{ opacity: 0, y: 40, scale: 0.85, rotate: -8 }}
          animate={{ opacity: 1, y: 0, scale: 1, rotate: -2 }}
          whileHover={{ rotate: 0, scale: 1.03 }}
          transition={{ type: 'spring', stiffness: 220, damping: 16 }}
        />
      ) : (
        <div className="share-preview placeholder">{failed ? "Couldn't make the picture." : 'Making your picture…'}</div>
      )}

      {image && (
        <motion.div
          className="share-actions"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
        >
          {canShare && (
            <button className="btn" onClick={share}>
              Share
            </button>
          )}
          {canCopyImage && (
            <button className={`btn ${canShare ? 'secondary' : ''}`} onClick={copyImage}>
              Copy image
            </button>
          )}
          <a className="btn secondary" href={image.url} download={FILE_NAME}>
            Download
          </a>
          <button className="btn secondary" onClick={copyLink}>
            Copy link
          </button>
        </motion.div>
      )}
      <div role="status" className="share-note-wrap">
        <AnimatePresence>
          {note && (
          <motion.p
            key={note}
            className="share-note"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
          >
            {note}
          </motion.p>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}
