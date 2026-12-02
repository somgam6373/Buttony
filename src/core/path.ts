import type { CutShape } from './types'

export const TAU = Math.PI * 2

export function rrPath(p: CanvasPath, x: number, y: number, w: number, h: number, r: number) {
  r = Math.max(0, Math.min(r, w / 2, h / 2))
  p.moveTo(x + r, y)
  p.arcTo(x + w, y, x + w, y + h, r)
  p.arcTo(x + w, y + h, x, y + h, r)
  p.arcTo(x, y + h, x, y, r)
  p.arcTo(x, y, x + w, y, r)
  p.closePath()
}

export function rrPathFill(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath()
  rrPath(c, x, y, w, h, r)
  c.fill()
}

/** 카메라 구멍 하나를 경로에 추가한다. 좌표는 mm, ppm(px/mm)으로 확대해 (ox, oy)에 놓는다. */
export function camShape(p: CanvasPath, ppm: number, ox: number, oy: number, s: CutShape) {
  if (s.k === 'rr') {
    rrPath(p, ox + s.x * ppm, oy + s.y * ppm, s.w * ppm, s.h * ppm, s.r * ppm)
  } else {
    const cx = ox + s.x * ppm, cy = oy + s.y * ppm, r = (s.d / 2) * ppm
    p.moveTo(cx + r, cy)
    p.arc(cx, cy, r, 0, TAU)
    p.closePath()
  }
}
