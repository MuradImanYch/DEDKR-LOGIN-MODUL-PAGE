import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'



export type GridLines = { w: number; h: number; xs: number[]; ys: number[] }

type Dot = {
  id: number
  dir: 'h' | 'v'
  pos: number // xəttin koordinatı
  from: number
  to: number
  duration: number
  delay: number
}

interface GridBeamsProps {
  /** background-da istifadə etdiyiniz eyni svg (import grid from '/grid.svg') */
  src: string
  /** avtomatik tapılmasa, xətləri əl ilə vermək üçün */
  lines?: GridLines
  /** eyni anda neçə nöqtə */
  count?: number
  /** neon rəngi */
  color?: string
  /** nöqtənin radiusu, ekran pikseli ilə */
  size?: number
  /** neon parıltının ölçüsü, ekran pikseli ilə. 0 = parıltı yoxdur */
  glow?: number
  /** parlaqlıq: 0–1 */
  brightness?: number
  /** nöqtənin arxasındakı qısa iz (px). 0 = iz yoxdur */
  trail?: number
  /** ekranı keçmə müddəti, saniyə [min, max]. Kiçik rəqəm = daha sürətli */
  duration?: [number, number]
  /** nöqtələr arası fasilə, saniyə [min, max] */
  pause?: [number, number]
  className?: string
}

// ---------- svg-dən xətləri çıxarmaq ----------

const cache = new Map<string, Promise<GridLines | null>>()
const r1 = (v: number) => Math.round(v * 10) / 10

function parsePath(d: string, addSeg: (x1: number, y1: number, x2: number, y2: number) => void) {
  const t = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g) || []
  let i = 0
  let cmd = ''
  let x = 0, y = 0, sx = 0, sy = 0
  const n = () => parseFloat(t[i++])

  while (i < t.length) {
    if (/^[a-zA-Z]$/.test(t[i])) cmd = t[i++]
    const rel = cmd === cmd.toLowerCase()
    switch (cmd.toUpperCase()) {
      case 'M':
        x = n() + (rel ? x : 0)
        y = n() + (rel ? y : 0)
        sx = x; sy = y
        cmd = rel ? 'l' : 'L'
        break
      case 'L': {
        const nx = n() + (rel ? x : 0)
        const ny = n() + (rel ? y : 0)
        addSeg(x, y, nx, ny)
        x = nx; y = ny
        break
      }
      case 'H': {
        const nx = n() + (rel ? x : 0)
        addSeg(x, y, nx, y)
        x = nx
        break
      }
      case 'V': {
        const ny = n() + (rel ? y : 0)
        addSeg(x, y, x, ny)
        y = ny
        break
      }
      case 'Z':
        addSeg(x, y, sx, sy)
        x = sx; y = sy
        break
      default:
        return
    }
  }
}

/**
 * Əsl grid xətləri svg boyunca uzanır; rəngli kletka və ya bəzək kənarları isə qısadır.
 * Ona görə hər koordinat üçün ümumi uzunluğu toplayırıq və yalnız uzun xətləri saxlayırıq.
 */
function pickLines(lens: Map<number, number>, coordMax: number, span: number) {
  const eps = 0.5
  // coordMax — koordinatın aralığı (0..coordMax), span — xəttin tam uzunluğu
  const all = [...lens.entries()].filter(([v]) => v > eps && v < coordMax - eps)
  const long = all.filter(([, len]) => len >= span * 0.5)
  const chosen = (long.length ? long : all).map(([v]) => v).sort((a, b) => a - b)
  // bir-birinə çox yaxın koordinatları (məs. 180 və 180.3) birləşdiririk
  return chosen.filter((v, i) => i === 0 || v - chosen[i - 1] > 1)
}

function parseGrid(text: string): GridLines | null {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml')
  const svg = doc.querySelector('svg')
  if (!svg) return null

  const vb = svg.getAttribute('viewBox')?.split(/[\s,]+/).map(Number)
  const w = vb?.[2] || parseFloat(svg.getAttribute('width') || '0')
  const h = vb?.[3] || parseFloat(svg.getAttribute('height') || '0')
  if (!w || !h) return null

  const xLen = new Map<number, number>() // şaquli xətlər: x → ümumi uzunluq
  const yLen = new Map<number, number>() // üfüqi xətlər: y → ümumi uzunluq
  const eps = 0.5
  const addSeg = (x1: number, y1: number, x2: number, y2: number) => {
    if (Math.abs(x1 - x2) < eps && Math.abs(y1 - y2) >= eps) {
      const k = r1(x1)
      xLen.set(k, (xLen.get(k) || 0) + Math.abs(y2 - y1))
    } else if (Math.abs(y1 - y2) < eps && Math.abs(x1 - x2) >= eps) {
      const k = r1(y1)
      yLen.set(k, (yLen.get(k) || 0) + Math.abs(x2 - x1))
    }
  }
  const num = (el: Element, a: string) => parseFloat(el.getAttribute(a) || '0')

  doc.querySelectorAll('line').forEach((l) =>
    addSeg(num(l, 'x1'), num(l, 'y1'), num(l, 'x2'), num(l, 'y2')),
  )
  doc.querySelectorAll('rect').forEach((r) => {
    const x = num(r, 'x'), y = num(r, 'y'), rw = num(r, 'width'), rh = num(r, 'height')
    if (rw >= w * 0.9 && rh >= h * 0.9) return // fon rect-i
    addSeg(x, y, x + rw, y)
    addSeg(x, y + rh, x + rw, y + rh)
    addSeg(x, y, x, y + rh)
    addSeg(x + rw, y, x + rw, y + rh)
  })
  doc.querySelectorAll('path').forEach((p) => parsePath(p.getAttribute('d') || '', addSeg))

  // şaquli xətt: x 0..w aralığında, uzunluğu h ilə müqayisə olunur; üfüqi — əksinə
  const result = { w, h, xs: pickLines(xLen, w, h), ys: pickLines(yLen, h, w) }
  return result.xs.length || result.ys.length ? result : null
}

/** grid.svg-dən xətləri oxuyur (keşlənir) — başqa komponentlər də xətlərə bağlana bilsin */
export function loadGrid(src: string) {
  if (!cache.has(src)) {
    cache.set(
      src,
      fetch(src).then((r) => r.text()).then(parseGrid).catch(() => null),
    )
  }
  return cache.get(src)!
}

// ---------- animasiya CSS-i (komponentin içində, ayrıca fayl lazım deyil) ----------

const CSS = `
.gb-dot {
  opacity: 0;
  animation-name: gb-move;
  animation-timing-function: linear;
  animation-fill-mode: both;
  animation-iteration-count: 1;
  will-change: transform, opacity;
}
@keyframes gb-move {
  0%   { transform: translate(var(--fx), var(--fy)); opacity: 0; }
  8%   { opacity: var(--o, 1); }
  92%  { opacity: var(--o, 1); }
  100% { transform: translate(var(--tx), var(--ty)); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) { .gb-dot { display: none; } }
`

// ---------- komponent ----------

const rand = (min: number, max: number) => Math.random() * (max - min) + min
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)]

export default function GridBeams({
  src,
  lines: manualLines,
  count = 8,
  color = '#22d3ee',
  size = 0.5,
  glow = 1.5,
  brightness = 0.6,
  trail = 6,
  duration = [4, 8],
  pause = [0.5, 3],
  className = '',
}: GridBeamsProps) {
  const uid = useId().replace(/:/g, '')
  const ref = useRef<SVGSVGElement>(null)
  const nextId = useRef(0)
  const [lines, setLines] = useState<GridLines | null>(manualLines ?? null)
  const [box, setBox] = useState({ w: 0, h: 0 })
  const [dots, setDots] = useState<Dot[]>([])

  useEffect(() => {
    if (manualLines) return setLines(manualLines)
    let alive = true
    loadGrid(src).then((l) => {
      if (!alive) return
      if (!l) console.warn('[GridBeams] grid.svg-dən xətlər tapılmadı — `lines` prop-u ilə verin.')
      setLines(l)
    })
    return () => { alive = false }
  }, [src, manualLines])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // "cover"-də svg-nin görünən hissəsi və 1 ekran pikselinin svg vahidi ilə dəyəri
  const view = (() => {
    if (!lines || !box.w || !box.h) return null
    const scale = Math.max(box.w / lines.w, box.h / lines.h)
    const vw = box.w / scale
    const vh = box.h / scale
    const x0 = (lines.w - vw) / 2
    const y0 = (lines.h - vh) / 2
    return {
      x0, y0, vw, vh,
      px: 1 / scale,
      xs: lines.xs.filter((x) => x > x0 && x < x0 + vw),
      ys: lines.ys.filter((y) => y > y0 && y < y0 + vh),
    }
  })()

  const px = view?.px ?? 1
  const r = size * px
  const tail = trail * px
  const margin = r + tail + glow * px * 3 // ekrandan tam çıxsın deyə

  const lineKey = (dir: Dot['dir'], pos: number) => `${dir}${pos}`

  /** `busy` — hazırda nöqtəsi olan xəttlər; yeni nöqtə yalnız boş xəttə düşür */
  const makeDot = (initial: boolean, busy: Set<string>): Dot | null => {
    if (!view) return null
    const freeYs = view.ys.filter((y) => !busy.has(lineKey('h', y)))
    const freeXs = view.xs.filter((x) => !busy.has(lineKey('v', x)))
    const canH = freeYs.length > 0
    const canV = freeXs.length > 0
    if (!canH && !canV) return null
    const dir: Dot['dir'] = canH && canV ? (Math.random() < 0.5 ? 'h' : 'v') : canH ? 'h' : 'v'
    const start = (dir === 'h' ? view.x0 : view.y0) - margin
    const end = (dir === 'h' ? view.x0 + view.vw : view.y0 + view.vh) + margin
    const reverse = Math.random() < 0.5
    const dur = rand(duration[0], duration[1])
    return {
      id: nextId.current++,
      dir,
      pos: dir === 'h' ? pick(freeYs) : pick(freeXs),
      from: reverse ? end : start,
      to: reverse ? start : end,
      duration: dur,
      // ilk açılışda mənfi delay: nöqtələr artıq yolun ortasında, dərhal görünür
      delay: initial ? -rand(dur * 0.1, dur * 0.85) : rand(pause[0], pause[1]),
    }
  }

  const viewKey = view ? `${view.x0}|${view.y0}|${view.xs.length}|${view.ys.length}` : ''
  useEffect(() => {
    if (!view) return
    const busy = new Set<string>()
    const initial: Dot[] = []
    for (let i = 0; i < count; i++) {
      const d = makeDot(true, busy)
      if (!d) break // boş xətt qalmayıb
      busy.add(lineKey(d.dir, d.pos))
      initial.push(d)
    }
    setDots(initial)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey, count])

  // nöqtə bitəndə öz xəttini boşaldır və başqa boş xəttə keçir
  const replaceDot = (id: number) =>
    setDots((prev) => {
      const busy = new Set(prev.filter((d) => d.id !== id).map((d) => lineKey(d.dir, d.pos)))
      return prev.map((d) => (d.id === id ? makeDot(false, busy) ?? d : d))
    })

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      viewBox={lines ? `0 0 ${lines.w} ${lines.h}` : undefined}
      preserveAspectRatio="xMidYMid slice"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    >
      <style>{CSS}</style>
      <defs>
        {/* neon: kiçik sıx parıltı + geniş yumşaq parıltı + ağ nüvə */}
        <filter
          id={`${uid}-neon`}
          filterUnits="userSpaceOnUse"
          x={-margin * 2}
          y={-margin * 2}
          width={margin * 4}
          height={margin * 4}
        >
          <feGaussianBlur in="SourceGraphic" stdDeviation={glow * px * 0.35} result="b1" />
          <feGaussianBlur in="SourceGraphic" stdDeviation={glow * px} result="b2" />
          <feMerge>
            <feMergeNode in="b2" />
            <feMergeNode in="b2" />
            <feMergeNode in="b1" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        {/* iz: nöqtədən geriyə doğru sönür (hərəkət istiqaməti +x) */}
        <linearGradient id={`${uid}-trail`} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor={color} stopOpacity="0.9" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      {dots.map((d) => {
        const isH = d.dir === 'h'
        // hərəkət istiqamətinə görə fırlatma: iz həmişə arxada qalsın
        const forward = d.to > d.from
        const angle = isH ? (forward ? 0 : 180) : forward ? 90 : 270
        // nöqtənin mərkəzi (0,0)-dadır → translate birbaşa xəttin koordinatına aparır
        const style = {
          '--fx': `${isH ? d.from : d.pos}px`,
          '--fy': `${isH ? d.pos : d.from}px`,
          '--tx': `${isH ? d.to : d.pos}px`,
          '--ty': `${isH ? d.pos : d.to}px`,
          '--o': brightness,
          animationDuration: `${d.duration}s`,
          animationDelay: `${d.delay}s`,
        } as CSSProperties

        return (
          <g key={d.id} className="gb-dot" style={style} onAnimationEnd={() => replaceDot(d.id)}>
            <g transform={`rotate(${angle})`} filter={`url(#${uid}-neon)`}>
              {tail > 0 && (
                <rect
                  x={-tail}
                  y={-r * 0.6}
                  width={tail}
                  height={r * 1.2}
                  rx={r * 0.6}
                  fill={`url(#${uid}-trail)`}
                />
              )}
              <circle r={r} fill={color} />
              <circle r={r * 0.55} fill="#ffffff" />
            </g>
          </g>
        )
      })}
    </svg>
  )
}

// =====================================================================
// GridCells — kletkaların özləri təsadüfi şəkildə yavaşca rənglənib sönür
// =====================================================================

type Cell = {
  id: number
  key: string
  i: number // sütun indeksi
  j: number // sətir indeksi
  x: number
  y: number
  w: number
  h: number
  duration: number
  delay: number
}

interface GridCellsProps {
  /** background-da istifadə etdiyiniz eyni svg */
  src: string
  lines?: GridLines
  /** eyni anda neçə kletka rənglənsin */
  count?: number
  /** kletkanın rəngi */
  color?: string
  /** rəngin ən güclü anındakı şəffaflığı: 0–1 */
  opacity?: number
  /** bir kletkanın açılıb-sönmə müddəti, saniyə [min, max] */
  duration?: [number, number]
  /** kletkalar arası fasilə, saniyə [min, max] */
  pause?: [number, number]
  className?: string
}

const CELL_CSS = `
.gb-cell {
  opacity: 0;
  animation-name: gb-cell-fade;
  animation-timing-function: ease-in-out;
  animation-fill-mode: both;
  animation-iteration-count: 1;
}
@keyframes gb-cell-fade {
  0%   { opacity: 0; }
  35%  { opacity: var(--o, 1); }
  65%  { opacity: var(--o, 1); }
  100% { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) { .gb-cell { display: none; } }
`

export function GridCells({
  src,
  lines: manualLines,
  count = 5,
  color = '#e2e8f0',
  opacity = 0.8,
  duration = [3, 6],
  pause = [0.3, 2],
  className = '',
}: GridCellsProps) {
  const ref = useRef<SVGSVGElement>(null)
  const nextId = useRef(0)
  const [lines, setLines] = useState<GridLines | null>(manualLines ?? null)
  const [box, setBox] = useState({ w: 0, h: 0 })
  const [cells, setCells] = useState<Cell[]>([])

  useEffect(() => {
    if (manualLines) return setLines(manualLines)
    let alive = true
    loadGrid(src).then((l) => alive && setLines(l))
    return () => { alive = false }
  }, [src, manualLines])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // ekranda görünən kletkaların siyahısı (xəttlər arasındakı düzbucaqlılar)
  const grid = (() => {
    if (!lines || !box.w || !box.h) return null
    const scale = Math.max(box.w / lines.w, box.h / lines.h)
    const vw = box.w / scale
    const vh = box.h / scale
    const x0 = (lines.w - vw) / 2
    const y0 = (lines.h - vh) / 2
    const bx = [0, ...lines.xs, lines.w]
    const by = [0, ...lines.ys, lines.h]
    const list: Omit<Cell, 'id' | 'duration' | 'delay'>[] = []
    for (let i = 0; i < bx.length - 1; i++) {
      for (let j = 0; j < by.length - 1; j++) {
        const x = bx[i], w = bx[i + 1] - x
        const y = by[j], h = by[j + 1] - y
        // kletkanın ən azı yarısı ekranda görünsün
        const visW = Math.min(x + w, x0 + vw) - Math.max(x, x0)
        const visH = Math.min(y + h, y0 + vh) - Math.max(y, y0)
        if (visW > w / 2 && visH > h / 2) list.push({ key: `${i}-${j}`, i, j, x, y, w, h })
      }
    }
    return { list, px: 1 / scale, key: `${x0}|${y0}|${list.length}` }
  })()

  // ---- "növbə": bütün kletkalar qarışdırılır, hamısı bir dəfə yanmamış heç biri təkrarlanmır ----
  const bag = useRef<string[]>([])
  const cellsRef = useRef<Cell[]>([])
  const timers = useRef<number[]>([])

  const refillBag = () => {
    if (!grid) return
    const keys = grid.list.map((c) => c.key)
    for (let k = keys.length - 1; k > 0; k--) {
      const r = Math.floor(Math.random() * (k + 1))
      ;[keys[k], keys[r]] = [keys[r], keys[k]]
    }
    bag.current = keys
  }

  const isNear = (a: { i: number; j: number }, b: { i: number; j: number }) =>
    Math.abs(a.i - b.i) <= 1 && Math.abs(a.j - b.j) <= 1

  /** Növbədən, hazırda yanan kletkalara (və onların 8 qonşusuna) toxunmayan ilk kletkanı götürür */
  const takeFromBag = (initial: boolean, busy: Cell[]): Cell | null => {
    if (!grid) return null
    const byKey = new Map(grid.list.map((c) => [c.key, c]))
    for (let attempt = 0; attempt < 2; attempt++) {
      if (!bag.current.length) refillBag()
      const idx = bag.current.findIndex((k) => {
        const c = byKey.get(k)
        return !!c && !busy.some((b) => isNear(b, c))
      })
      if (idx !== -1) {
        const c = byKey.get(bag.current.splice(idx, 1)[0])!
        const dur = rand(duration[0], duration[1])
        return {
          ...c,
          id: nextId.current++,
          duration: dur,
          // ilk açılışda bəziləri artıq rənglənmiş olsun
          delay: initial ? -rand(0, dur * 0.8) : rand(pause[0], pause[1]),
        }
      }
      // növbədə qalanların hamısı yanan kletkalara qonşudursa — yeni növbə ilə bir də yoxlayırıq
      if (bag.current.length) break
    }
    return null
  }

  const commit = (next: Cell[]) => {
    cellsRef.current = next
    setCells(next)
  }

  // boş yer yoxdursa, bir az gözləyib yenidən cəhd edirik (eyni kletkanı təkrar yandırmırıq)
  const addLater = () => {
    const t = window.setTimeout(() => {
      const c = takeFromBag(false, cellsRef.current)
      if (c) commit([...cellsRef.current, c])
      else addLater()
    }, 600)
    timers.current.push(t)
  }

  useEffect(() => {
    if (!grid) return
    refillBag()
    const initial: Cell[] = []
    for (let i = 0; i < count; i++) {
      const c = takeFromBag(true, initial)
      if (!c) break // yer qalmayıb
      initial.push(c)
    }
    commit(initial)
    return () => {
      timers.current.forEach(clearTimeout)
      timers.current = []
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid?.key, count])

  // kletka sönəndə növbədən növbəti uyğun kletka yanır
  const replaceCell = (id: number) => {
    const others = cellsRef.current.filter((c) => c.id !== id)
    const next = takeFromBag(false, others)
    if (next) commit([...others, next])
    else {
      commit(others)
      addLater()
    }
  }

  // xəttlərin üstünü örtməsin deyə kletkanı hər tərəfdən 1px içəri çəkirik
  const inset = grid ? grid.px : 0

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      viewBox={lines ? `0 0 ${lines.w} ${lines.h}` : undefined}
      preserveAspectRatio="xMidYMid slice"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    >
      <style>{CELL_CSS}</style>
      {cells.map((c) => (
        <rect
          key={c.id}
          className="gb-cell"
          x={c.x + inset}
          y={c.y + inset}
          width={Math.max(c.w - inset * 2, 0)}
          height={Math.max(c.h - inset * 2, 0)}
          fill={color}
          style={
            {
              '--o': opacity,
              animationDuration: `${c.duration}s`,
              animationDelay: `${c.delay}s`,
            } as CSSProperties
          }
          onAnimationEnd={() => replaceCell(c.id)}
        />
      ))}
    </svg>
  )
}