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
  const strokes = useRef<{ x: number; y: number }[][]>([]) // so Undo can redraw all but the last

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
    strokes.current.at(-1)!.push(to)
  }

  function start(e: PointerEvent<HTMLCanvasElement>) {
    if (locked) return
    e.currentTarget.setPointerCapture(e.pointerId)
    last.current = null
    strokes.current.push([])
    draw(point(e)) // a tap leaves a dot, which matters for kudlit marks
    onInkChange(true)
  }

  function move(e: PointerEvent<HTMLCanvasElement>) {
    if (last.current && !locked) draw(point(e))
  }

  function redraw() {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (const stroke of strokes.current) {
      ctx.beginPath()
      stroke.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
      if (stroke.length === 1) ctx.lineTo(stroke[0].x, stroke[0].y) // a tap is a dot
      ctx.stroke()
    }
    onInkChange(strokes.current.length > 0)
  }

  function clear() {
    strokes.current = []
    redraw()
  }

  function undo() {
    strokes.current.pop()
    redraw()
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
      <div>
        <button className="link-btn" onClick={undo} disabled={locked}>
          Undo
        </button>
        <button className="link-btn" onClick={clear} disabled={locked}>
          Clear
        </button>
      </div>
    </div>
  )
}
