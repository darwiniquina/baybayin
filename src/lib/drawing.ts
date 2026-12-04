// Checks a hand drawing by shape, not stroke order. The drawing and each
// character are cropped to their ink and scaled to a small grid. The drawing
// counts as correct when the target is (nearly) the closest of all characters
// the learner has seen, at the best of a few small tilts, so look-alikes
// (ka / i, na / ba) are told apart.
// shortcut: template matching, not a trained model. Upgrade if real users get
// fair drawings rejected (or scribbles accepted) too often.

export const GRID = 32
// Average grid cells a line may be off by; rejects scribbles that are merely
// "least bad".
export const MAX_DISTANCE = 1.75 // clean copies measured at up to ~1.1

function inkCells(grid: Uint8Array, size: number): [number, number][] {
  const cells: [number, number][] = []
  for (let i = 0; i < grid.length; i++) if (grid[i]) cells.push([i % size, Math.floor(i / size)])
  return cells
}

// Average distance from each ink cell of `from` to the nearest ink cell of `to`.
function meanNearest(from: [number, number][], to: [number, number][]): number {
  let sum = 0
  for (const [x, y] of from) {
    let best = Infinity
    for (const [tx, ty] of to) best = Math.min(best, (x - tx) ** 2 + (y - ty) ** 2)
    sum += Math.sqrt(best)
  }
  return sum / from.length
}

// Symmetric: a drawing that misses half the character, or adds extra strokes,
// scores worse than one that just wobbles.
export function shapeDistance(a: Uint8Array, b: Uint8Array, size = GRID): number {
  const ca = inkCells(a, size)
  const cb = inkCells(b, size)
  if (ca.length === 0 || cb.length === 0) return Infinity
  return (meanNearest(ca, cb) + meanNearest(cb, ca)) / 2
}

// A hand trace is rarely upright; ka / da / i only differ by a few cells, so a
// small tilt used to make a look-alike win.
const TILTS = [-15, -10, -5, 0, 5, 10, 15] // degrees
// How much worse than the best match the target may score and still pass.
export const SLACK = 0.3

function rotate(grid: Uint8Array, degrees: number, size: number): Uint8Array {
  if (degrees === 0) return grid
  const [sin, cos] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)]
  const mid = (size - 1) / 2
  const out = new Uint8Array(grid.length)
  for (const [x, y] of inkCells(grid, size)) {
    const rx = Math.round(mid + (x - mid) * cos - (y - mid) * sin)
    const ry = Math.round(mid + (x - mid) * sin + (y - mid) * cos)
    if (rx >= 0 && rx < size && ry >= 0 && ry < size) out[ry * size + rx] = 1
  }
  return out
}

export function isCorrectDrawing(
  drawn: Uint8Array,
  target: string,
  templates: Map<string, Uint8Array>,
  size = GRID,
): boolean {
  const tilted = TILTS.map((t) => rotate(drawn, t, size))
  let targetDistance = Infinity
  let bestDistance = Infinity
  for (const [glyph, grid] of templates) {
    const d = Math.min(...tilted.map((t) => shapeDistance(t, grid, size)))
    if (glyph === target) targetDistance = d
    bestDistance = Math.min(bestDistance, d)
  }
  return targetDistance <= MAX_DISTANCE && targetDistance <= bestDistance + SLACK
}

// ---- Browser-only helpers below (canvas) ----

// Crop a canvas to its ink and scale it into a GRID x GRID ink map, keeping
// the aspect ratio so tall and wide characters are not distorted.
export function canvasToGrid(source: HTMLCanvasElement): Uint8Array | null {
  const { width, height } = source
  const pixels = source.getContext('2d')!.getImageData(0, 0, width, height).data
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3] > 64) {
        minX = Math.min(minX, x)
        maxX = Math.max(maxX, x)
        minY = Math.min(minY, y)
        maxY = Math.max(maxY, y)
      }
    }
  }
  if (maxX < 0) return null

  const w = maxX - minX + 1
  const h = maxY - minY + 1
  const scale = (GRID - 2) / Math.max(w, h)
  const small = document.createElement('canvas')
  small.width = small.height = GRID
  const ctx = small.getContext('2d')!
  ctx.drawImage(source, minX, minY, w, h, (GRID - w * scale) / 2, (GRID - h * scale) / 2, w * scale, h * scale)

  const data = ctx.getImageData(0, 0, GRID, GRID).data
  const grid = new Uint8Array(GRID * GRID)
  for (let i = 0; i < grid.length; i++) grid[i] = data[i * 4 + 3] > 64 ? 1 : 0
  return grid
}

export const GLYPH_FONT = "'Noto Sans Tagalog'"

export function glyphToGrid(glyph: string): Uint8Array | null {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 240
  const ctx = canvas.getContext('2d')!
  ctx.font = `160px ${GLYPH_FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(glyph, 120, 120)
  return canvasToGrid(canvas)
}

const templateCache = new Map<string, Uint8Array | null>()

// candidates: every character the learner could be confusing this one with.
export async function checkDrawing(drawing: HTMLCanvasElement, target: string, candidates: string[]): Promise<boolean> {
  await document.fonts.load(`160px ${GLYPH_FONT}`, candidates.join(''))
  const drawn = canvasToGrid(drawing)
  if (!drawn) return false
  const templates = new Map<string, Uint8Array>()
  for (const glyph of new Set([target, ...candidates])) {
    if (!templateCache.has(glyph)) templateCache.set(glyph, glyphToGrid(glyph))
    const grid = templateCache.get(glyph)
    if (grid) templates.set(glyph, grid)
  }
  return isCorrectDrawing(drawn, target, templates)
}
