import type { Pt } from '../core/types'
import { polyCentroid, currentPatchwork } from '../domain/patchworkGeometry'
import { interactPing } from '../render/redraw'
import { drawScene, type CutDraft, type ResizeHandle } from '../render/scene'
import { S, caseCardOpen, currentModel, notify, subscribe, ui } from '../store/studio'

/*
 * 미리보기 캔버스의 화면 좌표계. 상태(S)가 아니라 보기 방식만 다룬다.
 * 캔버스 px = CSS px × dpr.
 */

/** 줌 배율과 화면 중심(mm) */
export const Z = { s: 1, cx: 0, cy: 0 }
/** 마지막으로 그린 배치. 포인터 좌표를 mm로 바꿀 때 쓴다. */
export const view = { ppm: 4, ox: 0, oy: 0, handle: null as ResizeHandle | null }
/** 상호작용 중에만 그리는 표시 */
export const overlay = {
  cutDraft: null as CutDraft | null,
  snapHint: null as Pt | null,
  sizing: false,
}
export const vp = { dpr: 1 }

let cv: HTMLCanvasElement | null = null
let stage: HTMLElement | null = null
let ctx: CanvasRenderingContext2D | null = null
let frame = 0

function layout(z: { s: number; cx: number; cy: number }) {
  const W = cv!.width, H = cv!.height, dpr = vp.dpr, m = currentModel(), pad = 14 * dpr, th = m.h
  let eT = 0, eB = 0
  if (ui.cutMode) {
    // 자르기 도구 막대와 안내 배지에 가리지 않게 제품을 위아래로 피한다
    const bar = stage!.querySelector<HTMLElement>('.cutbar'), badge = stage!.querySelector<HTMLElement>('.cutbadge')
    if (bar) {
      eB = (bar.offsetHeight + 60) * dpr
      eT = (badge ? badge.offsetHeight + 12 : 0) * dpr
    }
  }
  const H2 = H - eT - eB, base = Math.min((W - pad * 2) / m.w, (H2 - pad * 2 - 26 * dpr) / th), ppm = base * z.s
  return { ppm, ox: (W - m.w * ppm) / 2 - z.cx * ppm, oy: eT + (H2 - 26 * dpr - th * ppm) / 2 + 4 * dpr - z.cy * ppm }
}

export function renderNow() {
  if (!cv || !ctx) return
  cancelAnimationFrame(frame)
  frame = 0
  ctx.clearRect(0, 0, cv.width, cv.height)
  const L = layout(Z)
  view.ppm = L.ppm
  view.ox = L.ox
  view.oy = L.oy
  view.handle = drawScene(ctx, S, L.ppm, L.ox, L.oy, {
    shadow: true,
    overlay: { dpr: vp.dpr, cutMode: ui.cutMode, cutDraft: overlay.cutDraft, snapHint: overlay.snapHint, sizing: overlay.sizing, pick: caseCardOpen() ? ui.caseCard : '' },
  })
}

/** 다음 프레임에 한 번 그린다. React가 DOM을 갱신한 뒤라 자르기 막대 높이도 반영된다. */
export function requestRender() {
  if (!frame) frame = requestAnimationFrame(renderNow)
}

export function clampPan() {
  const m = currentModel(), th = m.h
  Z.cx = Math.max(-m.w * 0.6, Math.min(m.w * 0.6, Z.cx))
  Z.cy = Math.max(-th * 0.6, Math.min(th * 0.6, Z.cy))
}

/** (px, py) 지점을 고정한 채 배율을 바꾼다. 줌 표시를 갱신하려고 알림도 보낸다. */
export function zoomAt(ns: number, px: number, py: number) {
  ns = Math.max(0.5, Math.min(8, ns))
  const cur = layout(Z), mx = (px - cur.ox) / cur.ppm, my = (py - cur.oy) / cur.ppm
  const t = layout({ s: ns, cx: 0, cy: 0 })
  Z.s = ns
  Z.cx = (t.ox - px) / t.ppm + mx
  Z.cy = (t.oy - py) / t.ppm + my
  clampPan()
  notify()
}

export function zoomStep(f: number) {
  if (!cv) return
  interactPing()
  zoomAt(Z.s * f, cv.width / 2, cv.height / 2)
}

export function resetZoom() {
  Z.s = 1
  Z.cx = 0
  Z.cy = 0
  notify()
}

function resize() {
  if (!cv || !stage) return
  vp.dpr = Math.min(window.devicePixelRatio || 1, 2.5)
  const r = stage.getBoundingClientRect()
  cv.width = Math.max(10, Math.round(r.width * vp.dpr))
  cv.height = Math.max(10, Math.round(r.height * vp.dpr))
  // 캔버스 크기를 바꾸면 내용이 지워지므로 바로 그린다
  renderNow()
}

/** 선택한 조각이 미리보기 아래 조각 편집 카드에 가려지면 위로 끌어올린다. */
export function revealSelectedPatch() {
  const g = currentPatchwork(S), card = stage?.querySelector<HTMLElement>('.pedit')
  if (!g || S.selPatch == null || !card || card.hidden || !stage) return
  const pl = g.polys[S.selPatch]
  if (!pl) return
  const c = polyCentroid(pl), dpr = vp.dpr, sy = view.oy + c[1] * view.ppm, cardTop = (stage.clientHeight - card.offsetHeight - 16) * dpr
  if (sy > cardTop - 24 * dpr) {
    Z.cy += (sy - (cardTop - 70 * dpr)) / view.ppm
    clampPan()
    requestRender()
  }
}

/** 캔버스를 연결한다. 상태가 바뀔 때마다 다시 그리고, 자르기 모드가 바뀌면 줌을 초기화한다. 정리 함수를 돌려준다. */
export function attachViewport(canvas: HTMLCanvasElement, stageEl: HTMLElement) {
  cv = canvas
  stage = stageEl
  ctx = canvas.getContext('2d')
  let lastCut = ui.cutMode
  const unsub = subscribe(() => {
    if (ui.cutMode !== lastCut) {
      lastCut = ui.cutMode
      Z.s = 1
      Z.cx = 0
      Z.cy = 0
      canvas.style.cursor = ui.cutMode ? 'crosshair' : ''
    }
    requestRender()
  })
  const ro = new ResizeObserver(resize)
  ro.observe(stageEl)
  resize()
  return () => {
    unsub()
    ro.disconnect()
    cancelAnimationFrame(frame)
    frame = 0
    cv = stage = ctx = null
  }
}
