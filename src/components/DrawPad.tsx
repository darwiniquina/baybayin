import { useEffect, useRef, type PointerEvent, type RefObject } from 'react'

type Props = {
  canvasRef: RefObject<HTMLCanvasElement | null>
  guide: string | null // faint character to trace over, or null to draw from memory
  locked: boolean
  onInkChange: (hasInk: boolean) => void
}

const LINE_WIDTH = 12 // CSS pixels

export default function DrawPad({ canvasRef, guide, locked, onInkChange }: Props) {
  const last = useRef<{ x: number; y: number } | null>(null)

  // Match the canvas pixels to its on-screen size so lines stay sharp on phones.
  useEffect(() => {
    const canvas = canvasRef.current!
    const ratio = window.devicePixelRatio || 1
    canvas.width = canvas.clientWidth * ratio
    canvas.height = canvas.clientHeight * ratio
    const ctx = canvas.getContext('2d')!
    ctx.scale(ratio, ratio)
    ctx.lineWidth = LINE_WIDTH
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#1d2421'
  }, [canvasRef])

  function point(e: PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  function draw(to: { x: number; y: number }) {
    const ctx = canvasRef.current!.getContext('2d')!
    const from = last.current ?? to
    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(to.x, to.y)
    ctx.stroke()
    last.current = to
  }

  function start(e: PointerEvent<HTMLCanvasElement>) {
    if (locked) return
    e.currentTarget.setPointerCapture(e.pointerId)
    last.current = null
    draw(point(e)) // a tap leaves a dot, which matters for kudlit marks
    onInkChange(true)
  }

  function move(e: PointerEvent<HTMLCanvasElement>) {
    if (last.current && !locked) draw(point(e))
  }

  function clear() {
    const canvas = canvasRef.current!
    canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height)
    onInkChange(false)
  }

  return (
    <div className="draw-wrap">
      <div className="draw-pad">
        {guide && (
          <span className="bay draw-guide" aria-hidden="true">
            {guide}
          </span>
        )}
        <canvas
          ref={canvasRef}
          aria-label="Drawing area"
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={() => (last.current = null)}
          onPointerCancel={() => (last.current = null)}
        />
      </div>
      <button className="link-btn" onClick={clear} disabled={locked}>
        Clear
      </button>
    </div>
  )
}
