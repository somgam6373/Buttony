import type { Btn, Patchwork, PatchSpec, ProductModel, Pt, StudioState } from '../core/types'
import { hex2rgb } from '../core/color'
import { mulberry, uid } from '../core/random'
import { FAB_RANDOM, palette } from './patchwork'
import { findModel, resolveModel } from './models'

export type Poly = [number, number][]

export interface PatchGeometry {
  polys: Poly[]
  specs: PatchSpec[]
  /** 아래 점들은 케이스 중심 기준 mm 좌표다. 단추 자동 맞춤과 배치에 쓴다. */
  verts: Pt[]
  mids: Pt[]
  cents: Pt[]
}

function segHitsPoly(P: Poly, x1: number, y1: number, x2: number, y2: number) {
  if (pointInPoly(P, x1, y1) || pointInPoly(P, x2, y2)) return true
  const cr = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length]
    const d1 = cr(x1, y1, x2, y2, a[0], a[1]), d2 = cr(x1, y1, x2, y2, b[0], b[1])
    const d3 = cr(a[0], a[1], b[0], b[1], x1, y1), d4 = cr(a[0], a[1], b[0], b[1], x2, y2)
    if (d1 > 0 !== d2 > 0 && d3 > 0 !== d4 > 0) return true
  }
  return false
}

/** 조각 다각형. k는 mm→출력 단위 배율이다. */
export function polysFor(Wmm: number, Hmm: number, scale: number, pw: Patchwork, k: number): Poly[] {
  if (pw.shape !== 'custom') return patchPolys(Wmm * k, Hmm * k, Math.max(2, scale) * k, pw.shape, pw.seed)
  const polys: Poly[] = !pw.base || pw.base === 'blank'
    ? [[[0, 0], [Wmm * k, 0], [Wmm * k, Hmm * k], [0, Hmm * k]]]
    : patchPolys(Wmm * k, Hmm * k, Math.max(2, scale) * k, pw.base, pw.seed)
  const minA = 0.8 * k * k
  for (const c of pw.cuts || []) {
    const x1 = c[0] * k, y1 = c[1] * k, x2 = c[2] * k, y2 = c[3] * k
    let nx = -(y2 - y1), ny = x2 - x1
    const L = Math.sqrt(nx * nx + ny * ny)
    if (L < 1e-6) continue
    nx /= L; ny /= L
    const cc = nx * x1 + ny * y1, n0 = polys.length
    for (let i = 0; i < n0; i++) {
      const P = polys[i]
      if (!segHitsPoly(P, x1, y1, x2, y2)) continue
      const a1 = clipPoly(P, nx, ny, cc), a2 = clipPoly(P, -nx, -ny, -cc)
      if (a1.length >= 3 && a2.length >= 3 && polyArea(a1) > minA && polyArea(a2) > minA) {
        polys[i] = a1
        polys.push(a2)
      }
    }
  }
  return polys
}

function clipPoly(poly: Poly, nx: number, ny: number, c: number): Poly {
  const out: Poly = [], n = poly.length
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], da = a[0] * nx + a[1] * ny - c, db = b[0] * nx + b[1] * ny - c
    if (da <= 0) out.push(a)
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t = da / (da - db)
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  }
  return out
}

export function polyArea(p: Poly) {
  let s = 0
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length]
    s += a[0] * b[1] - b[0] * a[1]
  }
  return Math.abs(s) / 2
}

export function polyCentroid(p: Poly): [number, number] {
  let x = 0, y = 0
  for (const q of p) { x += q[0]; y += q[1] }
  return [x / p.length, y / p.length]
}

export function insetPoly(p: Poly, d: number): Poly {
  const c = polyCentroid(p)
  let m = 1e9
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], ex = b[0] - a[0], ey = b[1] - a[1], L = Math.sqrt(ex * ex + ey * ey) || 1
    m = Math.min(m, Math.abs((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / L)
  }
  const k = Math.max(0, (m - d) / m)
  return p.map((q) => [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k])
}

function patchPolys(W: number, H: number, s: number, shape: string, seed: number): Poly[] {
  const P: Poly[] = [], rnd = mulberry(seed * 9973 + 7)
  if (shape === 'square' || shape === 'brick') {
    for (let j = 0; j * s < H; j++) {
      const off = shape === 'brick' && j & 1 ? -s / 2 : 0
      for (let x = off; x < W; x += s) P.push([[x, j * s], [x + s, j * s], [x + s, j * s + s], [x, j * s + s]])
    }
  } else if (shape === 'tri') {
    for (let y = 0; y < H; y += s)
      for (let x = 0; x < W; x += s) {
        if (rnd() < 0.5) {
          P.push([[x, y], [x + s, y], [x + s, y + s]])
          P.push([[x, y], [x + s, y + s], [x, y + s]])
        } else {
          P.push([[x, y], [x + s, y], [x, y + s]])
          P.push([[x + s, y], [x + s, y + s], [x, y + s]])
        }
      }
  } else if (shape === 'hex') {
    const r = s * 0.6, w = Math.sqrt(3) * r
    for (let j = -1; j * 1.5 * r < H + r; j++) {
      const ox = j & 1 ? w / 2 : 0
      for (let x = -w + ox; x < W + w; x += w) {
        const cy = j * 1.5 * r, h: Poly = []
        for (let k = 0; k < 6; k++) {
          const a = Math.PI / 6 + (k * Math.PI) / 3
          h.push([x + r * Math.cos(a), cy + r * Math.sin(a)])
        }
        P.push(h)
      }
    }
  } else {
    // 자유형(크레이지 퀼트): 큰 조각을 무작위 선으로 계속 반으로 나눈다
    const st: Poly[] = [[[0, 0], [W, 0], [W, H], [0, H]]], lim = s * s * 1.1
    let guard = 0
    while (st.length && guard++ < 900) {
      const p = st.pop()!, ar = polyArea(p)
      if (ar < lim || p.length < 3) {
        if (p.length >= 3) P.push(p)
        continue
      }
      let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9
      for (const q of p) { bx0 = Math.min(bx0, q[0]); by0 = Math.min(by0, q[1]); bx1 = Math.max(bx1, q[0]); by1 = Math.max(by1, q[1]) }
      const th = (bx1 - bx0 > by1 - by0 ? 0 : Math.PI / 2) + (rnd() - 0.5) * 1.1, nx = Math.cos(th), ny = Math.sin(th), c = polyCentroid(p)
      const c0 = c[0] * nx + c[1] * ny + (rnd() - 0.5) * 0.35 * Math.min(bx1 - bx0, by1 - by0)
      const a1 = clipPoly(p, nx, ny, c0), a2 = clipPoly(p, -nx, -ny, -c0)
      if (a1.length < 3 || a2.length < 3) {
        P.push(p)
        continue
      }
      st.push(a1, a2)
    }
  }
  return P
}

/** 조각마다 천 종류와 색. 시드로 정한 뒤 조각별 편집(ov)을 덮어쓴다. */
export function patchSpecs(n: number, pw: Patchwork): PatchSpec[] {
  const pal = palette(pw.pal), L = pal.length, rnd = mulberry((pw.seed || 1) * 31 + 3), out: PatchSpec[] = []
  // 빈 판에서 직접 자른 조각은 민무늬로 시작한다
  const blank = pw.shape === 'custom' && (pw.base || 'blank') === 'blank'
  let prev = -1
  for (let i = 0; i < n; i++) {
    let bi = Math.floor(rnd() * L)
    if (bi === prev) bi = (bi + 1) % L
    const ai = (bi + 2 + Math.floor(rnd() * (L - 3))) % L
    const ty = FAB_RANDOM[Math.floor(rnd() * FAB_RANDOM.length)], rot = [0, 90, 45][Math.floor(rnd() * 3)]
    const sp: PatchSpec = { base: pal[bi], acc: pal[ai], type: blank ? 'solid' : ty, rot, img: null }
    const ov = pw.ov && pw.ov[i]
    if (ov) {
      if (ov.type) sp.type = ov.type
      if (ov.base) sp.base = ov.base
      if (ov.acc) sp.acc = ov.acc
      if (ov.img) sp.img = ov.img
    }
    out.push(sp)
    prev = bi
  }
  return out
}

const geomCache = new Map<string, PatchGeometry>()

function pwGeom(m: ProductModel, scale: number, pw: Patchwork): PatchGeometry {
  const key = [m.w, m.h, JSON.stringify(m.cut || []), scale, pw.shape, pw.seed, pw.pal, JSON.stringify(pw.ov || {}), pw.shape === 'custom' ? pw.base + JSON.stringify(pw.cuts || []) : ''].join('|')
  const hit = geomCache.get(key)
  if (hit) return hit
  const polys = polysFor(m.w, m.h, scale, pw, 1), specs = patchSpecs(polys.length, pw)
  const seen: Record<string, 1> = {}, verts: Pt[] = [], mids: Pt[] = [], cents: Pt[] = []
  const inCam = (x: number, y: number) => (m.cut || []).some((s) => {
    if (s.k === 'rr') return x > s.x - 1.2 && x < s.x + s.w + 1.2 && y > s.y - 1.2 && y < s.y + s.h + 1.2
    const dx = x - s.x, dy = y - s.y
    return dx * dx + dy * dy < (s.d / 2 + 1.2) * (s.d / 2 + 1.2)
  })
  const ok = (x: number, y: number) => x > 1 && x < m.w - 1 && y > 1 && y < m.h - 1 && !inCam(x, y)
  const add = (arr: Pt[], x: number, y: number) => {
    const k = Math.round(x * 20) + ',' + Math.round(y * 20)
    if (seen[k]) return
    seen[k] = 1
    if (ok(x, y)) arr.push({ x: x - m.w / 2, y: y - m.h / 2 })
  }
  for (const p of polys) {
    for (const q of p) add(verts, q[0], q[1])
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length]
      add(mids, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    }
    const c = polyCentroid(p)
    add(cents, c[0], c[1])
  }
  const g = { polys, specs, verts, mids, cents }
  if (geomCache.size > 30) geomCache.clear()
  geomCache.set(key, g)
  return g
}

function pointInPoly(p: Poly, x: number, y: number) {
  let c = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i], b = p[j]
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c
  }
  return c
}

/** 케이스 중심 기준 mm 좌표 (xc, yc)에 있는 조각 번호. 없으면 -1. */
export function patchAt(g: PatchGeometry, m: ProductModel, xc: number, yc: number) {
  const x = xc + m.w / 2, y = yc + m.h / 2
  if (x < 0 || y < 0 || x > m.w || y > m.h) return -1
  for (let i = g.polys.length - 1; i >= 0; i--) if (pointInPoly(g.polys[i], x, y)) return i
  return -1
}

export function currentPatchwork(s: StudioState): PatchGeometry | null {
  return s.pat === 'patch' ? pwGeom(resolveModel(s), s.patScale, s.pw) : null
}

const lumOf = (h: string) => {
  const c = hex2rgb(h)
  return (c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114) / 255
}
const cdist = (a: string, b: string) => {
  const x = hex2rgb(a), y = hex2rgb(b)
  return Math.sqrt((x[0] - y[0]) ** 2 + (x[1] - y[1]) ** 2 + (x[2] - y[2]) ** 2) / 441
}

/** 단추가 놓인 조각 색과 대비되도록 단추·실·무늬 색을 고른다. 단추를 직접 바꾼다. */
export function matchButtonColor(b: Btn, i: number, g: PatchGeometry | null, m: ProductModel, palName: string, caseColor: string) {
  const pal = palette(palName).slice(), idx = g ? patchAt(g, m, b.x, b.y) : -1, base = idx >= 0 ? g!.specs[idx].base : caseColor
  const sc = pal
    .filter((c) => c.toLowerCase() !== base.toLowerCase())
    .map((c) => ({ c, d: Math.abs(lumOf(c) - lumOf(base)) + cdist(c, base) * 0.6 }))
    .sort((a, b2) => b2.d - a.d)
  const keepColor = b.mat === 'metal' || b.mat === 'wood' || b.mat === 'pearl'
  if (!keepColor && sc.length) b.color = sc[Math.min(sc.length - 1, (i * 7 + 3) % 3)].c
  const tcs = pal.map((c) => ({ c, d: Math.abs(lumOf(c) - lumOf(b.color)) + cdist(c, b.color) * 0.4 })).sort((a, b2) => b2.d - a.d)
  b.tc = tcs[0].c
  if (b.pat && b.pat !== 'none') b.pc = tcs[Math.min(1, tcs.length - 1)].c
}

/** 이음선 꼭짓점·중점·조각 중심 중 가까운 곳. 자동 맞춤이 꺼져 있으면 null. */
export function snapToSeam(s: StudioState, x: number, y: number): Pt | null {
  const g = currentPatchwork(s)
  if (!g || s.pw.snap === false) return null
  const th = Math.min(s.patScale * 0.22, 4)
  const groups = [g.verts, g.mids, g.cents]
  let best: Pt | null = null, bd = th * th
  for (let ai = 0; ai < groups.length; ai++)
    for (const q of groups[ai]) {
      // 꼭짓점을 조금 더 우선한다
      const d = (q.x - x) ** 2 + (q.y - y) ** 2 - (ai === 0 ? th * th * 0.35 : 0)
      if (d < bd) { bd = d; best = q }
    }
  return best ? { x: Math.round(best.x * 10) / 10, y: Math.round(best.y * 10) / 10 } : null
}

export type AutoStyle = Partial<Pick<Btn, 'shape' | 'holes' | 'mat' | 'color' | 'rim' | 'thread' | 'ts'>> & { size: number }

/** 시안용: 이음선/조각 중심 후보 중 서로 멀리 떨어진 n곳에 단추를 놓는다. */
export function autoButtons(mid: string, scale: number, pw: Patchwork, n: number, kind: string, styles: AutoStyle[], caseColor: string, anchor?: [number, number]): Btn[] {
  const m = findModel(mid), g = pwGeom(m, scale, pw), src = kind === 'cent' ? g.cents : kind === 'mid' ? g.mids : g.verts
  let camB = 0
  for (const s of m.cut || []) {
    const b = s.k === 'rr' ? s.y + s.h : s.y + s.d / 2
    if (b > camB) camB = b
  }
  let maxS = 0
  for (const st of styles) maxS = Math.max(maxS, st.size)
  const c = src.filter((q) => Math.abs(q.x) < m.w / 2 - maxS / 2 - 1.5 && q.y < m.h / 2 - maxS / 2 - 1.5 && q.y > -m.h / 2 + maxS / 2 + 1.5 && q.y + m.h / 2 > camB + maxS / 2 + 1)
  if (!c.length) return []
  const ax = anchor ? anchor[0] : 0, ay = anchor ? anchor[1] : m.h * 0.12
  const d2 = (a: Pt, x: number, y: number) => (a.x - x) ** 2 + (a.y - y) ** 2
  const pick = [c.reduce((a, q) => (d2(q, ax, ay) < d2(a, ax, ay) ? q : a), c[0])]
  while (pick.length < n && pick.length < c.length) {
    let bq: Pt | null = null, bdist = -1
    for (const q of c) {
      if (pick.includes(q)) continue
      let dm = 1e9
      for (const p of pick) dm = Math.min(dm, d2(p, q.x, q.y))
      if (dm > bdist) { bdist = dm; bq = q }
    }
    if (!bq) break
    pick.push(bq)
  }
  return pick.map((q, i) => {
    const st = styles[i % styles.length]
    const b: Btn = {
      id: uid(), x: Math.round(q.x * 10) / 10, y: Math.round(q.y * 10) / 10, shape: st.shape || 'round', size: st.size, holes: st.holes || '4',
      mat: st.mat || 'gloss', color: st.color || '#F4F1EA', rim: st.rim !== false, thread: st.thread !== false, tc: '#F4F1EA', ts: st.ts || 'x',
      rot: 0, pat: 'none', pc: '#F4F1EA', ps: 6,
    }
    matchButtonColor(b, i, g, m, pw.pal, caseColor)
    return b
  })
}
