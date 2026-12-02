import type { Pt, StudioState } from '../core/types'
import { TAU, camShape, rrPath, rrPathFill } from '../core/path'
import { darken, lighten } from '../core/color'
import { resolveModel } from '../domain/models'
import { currentPatchwork } from '../domain/patchworkGeometry'
import { drawButton } from './button'
import { caseOptions, drawCaseImage } from './case'
import { drawCamera } from './camera'

/** 자르기 중인 선. x·y는 케이스 중심 기준 mm, px·py는 누른 지점의 캔버스 px. */
export interface CutDraft { x1: number; y1: number; x2: number; y2: number; px: number; py: number }
/** 선택한 단추의 크기 조절 손잡이 (캔버스 px) */
export interface ResizeHandle { x: number; y: number; r: number; cx: number; cy: number }

export interface SceneOverlay {
  dpr: number
  cutMode: boolean
  cutDraft: CutDraft | null
  snapHint: Pt | null
  /** 크기 조절 중이면 지름 라벨을 보여 준다 */
  sizing: boolean
  /** 색 카드가 열린 대상을 표시한다 */
  pick: '' | 'case' | 'dev'
}

const ACCENT = '#3447D4'

/**
 * 제품, 케이스, 단추를 그린다. ppm은 px/mm, (ox, oy)는 제품 왼쪽 위.
 * overlay를 주면 선택 표시·조각 선택·자르기 선·맞춤 표시도 그리고, 크기 조절 손잡이 위치를 돌려준다.
 */
export function drawScene(c: CanvasRenderingContext2D, s: StudioState, ppm: number, ox: number, oy: number, opt: { shadow: boolean; overlay?: SceneOverlay }): ResizeHandle | null {
  const m = resolveModel(s), w = m.w * ppm, h = m.h * ppm
  // 제품 본체
  c.save()
  const back = new Path2D()
  rrPath(back, ox, oy, w, h, m.r * ppm)
  if (opt.shadow) { c.shadowColor = 'rgba(10,15,25,.40)'; c.shadowBlur = ppm * 8; c.shadowOffsetY = ppm * 3.5 }
  const bg = c.createLinearGradient(ox, oy, ox + w, oy + h)
  bg.addColorStop(0, lighten(s.devColor, 0.12))
  bg.addColorStop(1, darken(s.devColor, 0.12))
  c.fillStyle = bg
  c.fill(back)
  c.restore()

  drawCamera(c, m, ppm, ox, oy, s.devColor)
  drawCaseImage(c, m, ppm, ox, oy, caseOptions(s))
  for (const b of s.buttons) {
    c.save()
    c.translate(ox + w / 2 + b.x * ppm, oy + h / 2 + b.y * ppm)
    drawButton(c, b, (b.size / 2) * ppm, true)
    c.restore()
  }

  const o = opt.overlay
  if (!o) return null
  const dp = o.dpr
  let handle: ResizeHandle | null = null

  const sb = s.buttons.find((b) => b.id === s.sel)
  if (sb) {
    const R2 = (sb.size / 2) * ppm, bcx = ox + w / 2 + sb.x * ppm, bcy = oy + h / 2 + sb.y * ppm, rr = R2 * 1.22 + 3 * dp
    c.save()
    c.translate(bcx, bcy)
    c.setLineDash([6 * dp, 5 * dp])
    c.lineWidth = 2 * dp
    c.strokeStyle = ACCENT
    c.beginPath()
    c.arc(0, 0, rr, 0, TAU)
    c.stroke()
    c.setLineDash([])
    // 오른쪽 아래 크기 조절 손잡이
    const hd = Math.max(rr * 0.7071, 0), hx = hd, hy = hd, hr = 11 * dp
    c.shadowColor = 'rgba(20,30,50,.35)'
    c.shadowBlur = 6 * dp
    c.shadowOffsetY = 1.5 * dp
    c.beginPath()
    c.arc(hx, hy, hr, 0, TAU)
    c.fillStyle = '#fff'
    c.fill()
    c.shadowColor = 'transparent'
    c.lineWidth = 2.5 * dp
    c.strokeStyle = ACCENT
    c.stroke()
    c.lineWidth = 1.8 * dp
    c.lineCap = 'round'
    c.beginPath()
    const a = 4.2 * dp
    c.moveTo(hx - a, hy - a); c.lineTo(hx + a, hy + a)
    c.moveTo(hx - a, hy - a); c.lineTo(hx - a + 3 * dp, hy - a)
    c.moveTo(hx - a, hy - a); c.lineTo(hx - a, hy - a + 3 * dp)
    c.moveTo(hx + a, hy + a); c.lineTo(hx + a - 3 * dp, hy + a)
    c.moveTo(hx + a, hy + a); c.lineTo(hx + a, hy + a - 3 * dp)
    c.stroke()
    if (o.sizing) {
      const tx = sb.size + ' mm'
      c.font = '600 ' + 13 * dp + 'px system-ui,sans-serif'
      const tw = c.measureText(tx).width + 14 * dp, ty = hy + hr + 8 * dp
      c.fillStyle = 'rgba(27,36,48,.9)'
      rrPathFill(c, hx - tw / 2, ty, tw, 22 * dp, 6 * dp)
      c.fillStyle = '#fff'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(tx, hx, ty + 11 * dp)
    }
    c.restore()
    handle = { x: bcx + hx, y: bcy + hy, r: hr, cx: bcx, cy: bcy }
  }

  // 선택한 패치워크 조각, 케이스, 카메라: 은은한 바탕 + 흰 테두리 위 점선
  const mark = (p: Path2D) => {
    c.save()
    c.save()
    c.clip(p)
    c.fillStyle = 'rgba(52,71,212,.12)'
    c.fillRect(ox, oy, w, h)
    c.restore()
    c.lineJoin = 'round'
    c.lineWidth = 4.5 * dp
    c.strokeStyle = 'rgba(255,255,255,.9)'
    c.stroke(p)
    c.setLineDash([7 * dp, 5 * dp])
    c.lineWidth = 2.5 * dp
    c.strokeStyle = ACCENT
    c.stroke(p)
    c.restore()
  }
  if (s.pat === 'patch' && s.selPatch != null) {
    const pl = currentPatchwork(s)?.polys[s.selPatch]
    if (pl) {
      const p = new Path2D()
      p.moveTo(ox + pl[0][0] * ppm, oy + pl[0][1] * ppm)
      for (let i = 1; i < pl.length; i++) p.lineTo(ox + pl[i][0] * ppm, oy + pl[i][1] * ppm)
      p.closePath()
      mark(p)
    }
  }
  if (o.pick === 'case') mark(back)
  else if (o.pick === 'dev') {
    const p = new Path2D()
    for (const cs of m.cut) camShape(p, ppm, ox, oy, cs)
    mark(p)
  }

  // 자르기 선: 연장선(점선)과 실제 선
  const cd = o.cutDraft
  if (s.pat === 'patch' && s.pw.shape === 'custom' && (o.cutMode || cd)) {
    c.save()
    c.beginPath()
    c.rect(ox, oy, w, h)
    c.clip()
    if (cd) {
      const x1 = ox + w / 2 + cd.x1 * ppm, y1 = oy + h / 2 + cd.y1 * ppm, x2 = ox + w / 2 + cd.x2 * ppm, y2 = oy + h / 2 + cd.y2 * ppm
      const dxl = x2 - x1, dyl = y2 - y1, ll = Math.sqrt(dxl * dxl + dyl * dyl) || 1, ex = (dxl / ll) * 4000, ey = (dyl / ll) * 4000
      c.setLineDash([3 * dp, 6 * dp])
      c.lineWidth = 1.5 * dp
      c.strokeStyle = 'rgba(52,71,212,.55)'
      c.beginPath()
      c.moveTo(x1 - ex, y1 - ey)
      c.lineTo(x2 + ex, y2 + ey)
      c.stroke()
      c.setLineDash([])
      c.lineCap = 'round'
      c.lineWidth = 5 * dp
      c.strokeStyle = 'rgba(255,255,255,.9)'
      c.beginPath()
      c.moveTo(x1, y1)
      c.lineTo(x2, y2)
      c.stroke()
      c.lineWidth = 2.5 * dp
      c.strokeStyle = ACCENT
      c.stroke()
      for (const q of [[x1, y1], [x2, y2]]) {
        c.beginPath()
        c.arc(q[0], q[1], 5 * dp, 0, TAU)
        c.fillStyle = '#fff'
        c.fill()
        c.lineWidth = 2 * dp
        c.strokeStyle = ACCENT
        c.stroke()
      }
    }
    c.restore()
  }

  // 이음선 자동 맞춤 위치
  if (o.snapHint) {
    const sx = ox + w / 2 + o.snapHint.x * ppm, sy = oy + h / 2 + o.snapHint.y * ppm
    c.save()
    c.strokeStyle = ACCENT
    c.lineWidth = 2 * dp
    c.beginPath()
    c.moveTo(sx - 9 * dp, sy)
    c.lineTo(sx + 9 * dp, sy)
    c.moveTo(sx, sy - 9 * dp)
    c.lineTo(sx, sy + 9 * dp)
    c.stroke()
    c.restore()
  }
  return handle
}
