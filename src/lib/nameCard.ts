// Draws the share image: the learner's own handwritten name in Baybayin next to the printed form,
// as a vertical story picture.
// Everything runs on the device; nothing is uploaded.

export const CARD_W = 1080
export const CARD_H = 1920 // 9:16, the size of a Facebook or Instagram story

const SANS = 'Nunito, system-ui, sans-serif'
const PAPER = '#fdfaf3'
const MUTED = '#8a9692'
const GREEN_DARK = '#17905a'
const GOLD = '#ffc23d'

// Largest font size, at most `max`, at which text measured by `width(size)` fits `maxWidth`.
// Text width grows in proportion to font size, so one measurement is enough.
export function fitFontSize(width: (size: number) => number, maxWidth: number, max: number, min: number): number {
  const w = width(max)
  if (w <= maxWidth) return max
  return Math.max(min, Math.floor((max * maxWidth) / w))
}

// Greedy wrap of word widths into lines (lists of word indexes) no wider than maxWidth.
// A word wider than maxWidth still gets a line of its own.
export function wrapWidths(widths: number[], gap: number, maxWidth: number): number[][] {
  const lines: number[][] = []
  let used = 0
  widths.forEach((w, i) => {
    const line = lines.at(-1)
    if (line && used + gap + w <= maxWidth) {
      line.push(i)
      used += gap + w
    } else {
      lines.push([i])
      used = w
    }
  })
  return lines
}

// "maria clara" -> "Maria Clara"
export const displayName = (name: string) =>
  name.trim().replace(/\s+/g, ' ').replace(/(^|\s)\S/g, (c) => c.toUpperCase())

type Box = { x0: number; y0: number; x1: number; y1: number }

// The area of a drawing that has ink in it, or null for an empty pad.
function inkBounds(canvas: HTMLCanvasElement): Box | null {
  const { width, height } = canvas
  const alpha = canvas.getContext('2d')!.getImageData(0, 0, width, height).data
  let box: Box | null = null
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (alpha[(y * width + x) * 4 + 3] < 40) continue
      if (!box) box = { x0: x, y0: y, x1: x, y1: y }
      else {
        box.x0 = Math.min(box.x0, x)
        box.x1 = Math.max(box.x1, x)
        box.y0 = Math.min(box.y0, y)
        box.y1 = Math.max(box.y1, y)
      }
    }
  }
  return box
}

// Printed on the picture and in the copied link.
export const SITE_URL = 'baybayinn.vercel.app'

const BAY = '"Noto Sans Tagalog"'
const PRINTED_INK = '#5f6c68'
const GREEN = '#22b573'
const GREEN_SOFT = '#e3f6ec'

// Faint letters scattered behind everything: [glyph, x, y, size, tilt in degrees].
const BACKDROP: [string, number, number, number, number][] = [
  ['ᜀ', 120, 150, 170, -12], ['ᜊ', 560, 110, 120, 8], ['ᜃ', 960, 190, 190, 14],
  ['ᜋ', 70, 560, 150, 10], ['ᜐ', 1010, 640, 160, -10], ['ᜈ', 140, 1040, 130, -6],
  ['ᜉ', 960, 1120, 150, 12], ['ᜆ', 90, 1460, 170, 8], ['ᜌ', 1000, 1520, 140, -14],
  ['ᜑ', 330, 1840, 120, 6], ['ᜎ', 800, 1860, 130, -8], ['ᜄ', 560, 1640, 100, 10],
]

type Options = {
  name: string // the name as typed
  written: string // the name in printed Baybayin, words separated by spaces
  words: HTMLCanvasElement[][] // the learner's drawings, one list per word
  mascot: SVGSVGElement // Ba, copied from the page
}

export async function drawNameCard({ name, written, words, mascot }: Options): Promise<Blob> {
  await Promise.all([
    document.fonts.load(`900 80px Nunito`),
    document.fonts.load(`800 40px Nunito`),
    document.fonts.load(`120px ${BAY}`, written + BACKDROP.map((b) => b[0]).join('')),
  ])
  const ba = await svgToImage(mascot)

  const canvas = document.createElement('canvas')
  canvas.width = CARD_W
  canvas.height = CARD_H
  const ctx = canvas.getContext('2d')!
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const cx = CARD_W / 2

  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, CARD_W, CARD_H)
  ctx.fillStyle = 'rgba(34, 181, 115, 0.08)'
  for (const [glyph, x, y, size, tilt] of BACKDROP) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate((tilt * Math.PI) / 180)
    ctx.font = `${size}px ${BAY}`
    ctx.fillText(glyph, 0, 0)
    ctx.restore()
  }

  ctx.fillStyle = MUTED
  ctx.font = `800 42px ${SANS}`
  ctx.fillText('My name in Baybayin', cx, 250)

  // Their handwriting, then the printed letters under it to compare.
  // Their handwriting on a white card, with the printed form under it as a small caption.
  ctx.save()
  ctx.shadowColor = 'rgba(43, 58, 53, 0.10)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 14
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.roundRect(70, 320, CARD_W - 140, 640, 48)
  ctx.fill()
  ctx.restore()
  drawLabel(ctx, 'BY HAND', cx, 390)
  drawHandwriting(ctx, words, { cx, top: 440, maxWidth: 840, maxHeight: 480 })
  ctx.fillStyle = MUTED
  ctx.font = `800 30px ${SANS}`
  ctx.fillText('printed:', cx, 1020)
  drawPrinted(ctx, written, { cx, top: 1045, maxWidth: 820, maxHeight: 130 })

  const shown = displayName(name)
  ctx.font = `900 84px ${SANS}`
  const nameSize = fitFontSize((s) => (ctx.measureText(shown).width * s) / 84, 860, 84, 40)
  ctx.font = `900 ${nameSize}px ${SANS}`
  ctx.fillStyle = GREEN_DARK
  ctx.fillText(shown, cx, 1270)
  ctx.fillStyle = GOLD
  ctx.beginPath()
  ctx.roundRect(cx - 60, 1335, 120, 10, 5)
  ctx.fill()

  // The link, centered on the page, with a small Ba just to its left.
  const linkY = 1660
  ctx.fillStyle = MUTED
  ctx.font = `800 34px ${SANS}`
  const leadW = ctx.measureText('Learn yours in 10 minutes').width
  ctx.fillText('Learn yours in 10 minutes', cx, linkY - 32)
  ctx.fillStyle = GREEN_DARK
  ctx.font = `900 48px ${SANS}`
  const urlW = ctx.measureText(SITE_URL).width
  ctx.fillText(SITE_URL, cx, linkY + 22)
  const baSize = 120
  ctx.drawImage(ba, cx - Math.max(leadW, urlW) / 2 - 20 - baSize, linkY - baSize / 2, baSize, baSize)

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not make the image'))), 'image/png'),
  )
}

// A small rounded tag such as "BY HAND".
function drawLabel(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number) {
  ctx.font = `900 28px ${SANS}`
  const w = ctx.measureText(text).width + 48
  ctx.fillStyle = GREEN_SOFT
  ctx.beginPath()
  ctx.roundRect(cx - w / 2, y - 24, w, 48, 24)
  ctx.fill()
  ctx.fillStyle = GREEN
  ctx.fillText(text, cx, y + 1)
}

// The name in the Baybayin font, wrapped by word, as big as fits.
function drawPrinted(
  ctx: CanvasRenderingContext2D,
  written: string,
  area: { cx: number; top: number; maxWidth: number; maxHeight: number },
) {
  const words = written.split(' ').filter(Boolean)
  let size = 76 // caption size: smaller than the handwriting on purpose
  let lines: number[][] = []
  const measure = () => {
    ctx.font = `${size}px ${BAY}`
    const widths = words.map((w) => ctx.measureText(w).width)
    lines = wrapWidths(widths, size * 0.4, area.maxWidth)
    return lines.length * size * 1.3 <= area.maxHeight && lines.every((l) => l.reduce((s, i) => s + widths[i], 0) <= area.maxWidth)
  }
  while (size > 36 && !measure()) size -= 4
  ctx.fillStyle = PRINTED_INK
  const lineH = size * 1.3
  const firstY = area.top + area.maxHeight / 2 - ((lines.length - 1) * lineH) / 2
  lines.forEach((line, i) => ctx.fillText(line.map((w) => words[w]).join(' '), area.cx, firstY + i * lineH))
}

// Lays the drawn letters out like written words, centered, as large as fits the space.
function drawHandwriting(
  ctx: CanvasRenderingContext2D,
  words: HTMLCanvasElement[][],
  area: { cx: number; top: number; maxWidth: number; maxHeight: number },
) {
  const inked = words
    .map((word) => word.flatMap((c) => {
      const box = inkBounds(c)
      return box ? [{ c, box }] : []
    }))
    .filter((word) => word.length > 0)
  if (inked.length === 0) return

  // Every letter shares one top and bottom, so letters keep their size relative to each other.
  const all = inked.flat()
  const top = Math.min(...all.map((l) => l.box.y0))
  const bottom = Math.max(...all.map((l) => l.box.y1))
  const pad = (bottom - top) * 0.06 + 4
  const sliceH = bottom - top + pad * 2
  const sliceW = (box: Box) => box.x1 - box.x0 + pad * 2
  const wordWidths = inked.map((word) => word.reduce((sum, l) => sum + sliceW(l.box), 0))
  const wordGap = sliceH * 0.35

  // Shrink until the wrapped lines fit both ways (a line is never taller than 340px).
  let scale = 340 / sliceH
  let lines = wrapWidths(wordWidths.map((w) => w * scale), wordGap * scale, area.maxWidth)
  const lineWidth = (line: number[]) => (line.reduce((s, i) => s + wordWidths[i], 0) + wordGap * (line.length - 1)) * scale
  while (
    scale > 0.05 &&
    (lines.length * sliceH * scale > area.maxHeight || lines.some((line) => lineWidth(line) > area.maxWidth))
  ) {
    scale *= 0.92
    lines = wrapWidths(wordWidths.map((w) => w * scale), wordGap * scale, area.maxWidth)
  }

  const blockH = lines.length * sliceH * scale
  let y = area.top + (area.maxHeight - blockH) / 2
  for (const line of lines) {
    let x = area.cx - lineWidth(line) / 2
    for (const wi of line) {
      for (const { c, box } of inked[wi]) {
        const w = sliceW(box)
        ctx.drawImage(c, box.x0 - pad, top - pad, w, sliceH, x, y, w * scale, sliceH * scale)
        x += w * scale
      }
      x += wordGap * scale
    }
    y += sliceH * scale
  }
}

function svgToImage(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const copy = svg.cloneNode(true) as SVGSVGElement
  copy.setAttribute('viewBox', '-12 -12 144 144') // room for ears past the 120 box
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }))
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => reject(new Error('Could not draw the mascot'))
    img.src = url
  })
}
