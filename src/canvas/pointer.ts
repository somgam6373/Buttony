import type { Pt } from '../core/types'
import { currentPatchwork, patchAt, snapToSeam } from '../domain/patchworkGeometry'
import { interactPing } from '../render/redraw'
import { S, changed, currentModel, edit, notify, persist, pushUndo, refresh, selectedButton, setPeek, showTab, toast, ui, undoStack } from '../store/studio'
import { Z, clampPan, overlay, renderNow, revealSelectedPatch, view, vp, zoomAt } from './viewport'

/*
 * 미리보기 캔버스의 포인터 조작.
 * 단추 끌기, 크기 손잡이, 빈 곳 끌어 이동, 두 손가락 확대, 휠 확대, 자르기 선 긋기, 조각 탭 선택.
 */

type Drag = { id: string; ox: number; oy: number; sx: number; sy: number }
type Pan = { x: number; y: number; cx: number; cy: number; moved: boolean; tol?: number }
type Pinch = { d0: number; s0: number; mx: number; my: number }
type Sizing = { id: string; d0: number; s0: number }

const dist = (ax: number, ay: number, bx: number, by: number) => Math.sqrt((ax - bx) ** 2 + (ay - by) ** 2)

export function bindPointer(cv: HTMLCanvasElement) {
  let drag: Drag | null = null, pan: Pan | null = null, pinch: Pinch | null = null, sizing: Sizing | null = null
  const ptrs = new Map<number, Pt>()
  const setSizing = (v: Sizing | null) => {
    sizing = v
    overlay.sizing = !!v
  }

  /** 이벤트 위치 → 캔버스 px */
  const ptr = (e: PointerEvent | WheelEvent): Pt => {
    const r = cv.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * cv.width) / r.width, y: ((e.clientY - r.top) * cv.height) / r.height }
  }
  /** 캔버스 px → 케이스 중심 기준 mm */
  const toMM = (p: Pt): Pt => {
    const m = currentModel()
    return { x: (p.x - view.ox) / view.ppm - m.w / 2, y: (p.y - view.oy) / view.ppm - m.h / 2 }
  }
  const hit = (p: Pt) => {
    const q = toMM(p)
    for (let i = S.buttons.length - 1; i >= 0; i--) {
      const b = S.buttons[i]
      if (dist(q.x, q.y, b.x, b.y) <= Math.max((b.size / 2) * 0.95, 2.5)) return b
    }
    return null
  }
  const twoPts = () => [...ptrs.values()]
  /** 자르기 선 끝을 조각 꼭짓점이나 케이스 가장자리에 붙인다 */
  const cutSnapPt = (x: number, y: number): Pt & { snapped?: boolean } => {
    const g = currentPatchwork(S), th = (12 * vp.dpr) / view.ppm
    let best: Pt | null = null, bd = th * th
    if (g) for (const q of g.verts) {
      const d = (q.x - x) ** 2 + (q.y - y) ** 2
      if (d < bd) { bd = d; best = q }
    }
    if (!best) {
      const m = currentModel()
      for (const v of [-m.w / 2, m.w / 2]) if (Math.abs(x - v) < th) best = { x: v, y }
      for (const v of [-m.h / 2, m.h / 2]) if (Math.abs(y - v) < th) best = { x: best ? best.x : x, y: v }
    }
    return best ? { x: best.x, y: best.y, snapped: true } : { x, y }
  }
  const patchUnder = (p: Pt) => {
    const g = currentPatchwork(S), q = toMM(p)
    return g ? patchAt(g, currentModel(), q.x, q.y) : -1
  }

  function finishCut() {
    const cd = overlay.cutDraft!
    overlay.cutDraft = null
    const m = currentModel()
    if (dist(cd.x1, cd.y1, cd.x2, cd.y2) >= 3) {
      const before = currentPatchwork(S)!.polys.length
      edit(() => {
        S.pw.cuts = (S.pw.cuts || []).concat([[+(cd.x1 + m.w / 2).toFixed(2), +(cd.y1 + m.h / 2).toFixed(2), +(cd.x2 + m.w / 2).toFixed(2), +(cd.y2 + m.h / 2).toFixed(2)]])
      }, true)
      if (currentPatchwork(S)!.polys.length === before) {
        S.pw.cuts = S.pw.cuts.slice(0, -1)
        undoStack.pop()
        changed()
        toast('선이 조각을 가로지르지 않았어요. 조각을 끝까지 가로질러 그어 보세요')
      }
    } else {
      // 짧게 탭하면 조각 선택(다시 탭하면 해제)
      const ix = patchUnder({ x: cd.px, y: cd.py })
      S.selPatch = ix >= 0 && ix !== S.selPatch ? ix : null
      refresh()
      renderNow()
      if (S.selPatch != null) setTimeout(revealSelectedPatch, 30)
    }
  }

  function endPtr(e: PointerEvent) {
    ptrs.delete(e.pointerId)
    if (!ptrs.size) setPeek(false)
    if (overlay.cutDraft) {
      finishCut()
      return
    }
    if (pinch) {
      if (ptrs.size < 2) pinch = null
      if (ptrs.size === 1) {
        const v = twoPts()
        pan = { x: v[0].x, y: v[0].y, cx: Z.cx, cy: Z.cy, moved: true }
      } else pan = null
      return
    }
    if (sizing) {
      setSizing(null)
      persist()
      refresh()
      renderNow()
      return
    }
    if (pan) {
      if (!pan.moved) {
        // 빈 곳 탭: 단추 선택 해제, 패치워크면 조각 선택
        S.sel = null
        let tp: number | null = null
        const q = toMM(pan), m = currentModel()
        // 모델의 카메라 좌표는 왼쪽 위 기준, 단추 좌표는 가운데 기준
        const cx = q.x + m.w / 2, cy = q.y + m.h / 2
        const onCam = m.cut.some((s) => (s.k === 'rr' ? cx >= s.x && cx <= s.x + s.w && cy >= s.y && cy <= s.y + s.h : Math.hypot(cx - s.x, cy - s.y) <= s.d / 2))
        const prev = ui.caseCard
        ui.caseCard = ''
        if (onCam) ui.caseCard = prev === 'dev' ? '' : 'dev'
        else if (S.pat === 'patch') {
          const ix = patchUnder(pan)
          if (ix >= 0 && ix !== S.selPatch) tp = ix
        } else if (prev !== 'case' && Math.abs(q.x) <= m.w / 2 && Math.abs(q.y) <= m.h / 2) ui.caseCard = 'case'
        // 다시 탭하면 닫힌다
        S.selPatch = tp
        refresh()
        renderNow()
        if (tp != null) setTimeout(revealSelectedPatch, 30)
      }
      pan = null
    }
    if (drag) {
      drag = null
      overlay.snapHint = null
      persist()
      renderNow()
    }
  }

  function onDown(e: PointerEvent) {
    cv.focus({ preventScroll: true })
    const p = ptr(e)
    if (e.isPrimary || e.pointerType === 'mouse') {
      ptrs.clear()
      pinch = null
    }
    ptrs.set(e.pointerId, p)
    try {
      cv.setPointerCapture(e.pointerId)
    } catch {
      // 이미 놓친 포인터면 캡처할 수 없다
    }
    if (ptrs.size === 2) {
      overlay.cutDraft = null
      if (drag) { drag = null; persist() }
      if (sizing) { setSizing(null); persist() }
      pan = null
      const v = twoPts()
      pinch = { d0: Math.max(10, dist(v[0].x, v[0].y, v[1].x, v[1].y)), s0: Z.s, mx: (v[0].x + v[1].x) / 2, my: (v[0].y + v[1].y) / 2 }
      return
    }
    if (ptrs.size > 2) return
    if (ui.cutMode) {
      // 이동 도구를 켰거나 가운데 버튼으로 끌면 자르지 않고 화면을 옮긴다. 짧게 탭하면 조각 선택.
      if (ui.cutPan || e.button === 1) {
        pan = { x: p.x, y: p.y, cx: Z.cx, cy: Z.cy, moved: false, tol: e.pointerType === 'mouse' ? 6 : 14 }
        return
      }
      const q0 = toMM(p), sv = cutSnapPt(q0.x, q0.y)
      overlay.cutDraft = { x1: sv.x, y1: sv.y, x2: sv.x, y2: sv.y, px: p.x, py: p.y }
      renderNow()
      return
    }
    const hd = view.handle, sb = selectedButton()
    let onBody = false
    if (sb) {
      const q = toMM(p)
      onBody = dist(q.x, q.y, sb.x, sb.y) <= (sb.size / 2) * 0.85
    }
    if (hd && sb && !onBody && dist(p.x, p.y, hd.x, hd.y) <= Math.max(hd.r * 1.6, 24 * vp.dpr)) {
      pushUndo()
      setSizing({ id: sb.id, d0: Math.max(dist(p.x, p.y, hd.cx, hd.cy), 4), s0: sb.size })
      renderNow()
      return
    }
    const b = hit(p)
    if (b) {
      pushUndo()
      S.sel = b.id
      S.selPatch = null
      ui.caseCard = ''
      const q = toMM(p)
      drag = { id: b.id, ox: q.x - b.x, oy: q.y - b.y, sx: p.x, sy: p.y }
      showTab('btn')
      refresh()
      renderNow()
    } else {
      pan = { x: p.x, y: p.y, cx: Z.cx, cy: Z.cy, moved: false, tol: e.pointerType === 'touch' || e.pointerType === 'pen' ? 14 : 6 }
    }
  }

  function onMove(e: PointerEvent) {
    const p = ptr(e), dpr = vp.dpr
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, p)
    if (pinch && ptrs.size >= 2) {
      const v = twoPts(), d = dist(v[0].x, v[0].y, v[1].x, v[1].y), mx = (v[0].x + v[1].x) / 2, my = (v[0].y + v[1].y) / 2
      interactPing()
      setPeek(true)
      zoomAt((pinch.s0 * d) / pinch.d0, mx, my)
      Z.cx -= (mx - pinch.mx) / view.ppm
      Z.cy -= (my - pinch.my) / view.ppm
      clampPan()
      pinch.mx = mx
      pinch.my = my
      renderNow()
      return
    }
    const cd = overlay.cutDraft
    if (cd) {
      const q = toMM(p)
      let e2: Pt & { snapped?: boolean } = cutSnapPt(q.x, q.y)
      const adx = e2.x - cd.x1, ady = e2.y - cd.y1, aL = Math.sqrt(adx * adx + ady * ady)
      if (aL > 0 && !e2.snapped) {
        // 45° 단위 각도 근처면 그 각도로 맞춘다
        const an = Math.atan2(ady, adx), st = Math.PI / 4, rn = Math.round(an / st) * st
        if (Math.abs(an - rn) < (6 * Math.PI) / 180) e2 = { x: cd.x1 + Math.cos(rn) * aL, y: cd.y1 + Math.sin(rn) * aL }
      }
      cd.x2 = e2.x
      cd.y2 = e2.y
      renderNow()
      return
    }
    if (sizing) {
      const sb = selectedButton()
      if (!sb) {
        setSizing(null)
        return
      }
      const hd = view.handle || { cx: 0, cy: 0 }
      const d = dist(p.x, p.y, hd.cx, hd.cy), max = 40
      const ns = Math.max(4, Math.min(max, Math.round(((2 * Math.max(0, d - 3 * dpr)) / 1.22 / view.ppm) * 2) / 2))
      if (ns !== sb.size) {
        sb.size = ns
        notify()
        renderNow()
      }
      return
    }
    if (pan) {
      let ddx = p.x - pan.x, ddy = p.y - pan.y
      if (!pan.moved && Math.sqrt(ddx * ddx + ddy * ddy) > (pan.tol || 6) * dpr) {
        pan.moved = true
        pan.x = p.x
        pan.y = p.y
        ddx = 0
        ddy = 0
      }
      if (pan.moved) {
        cv.style.cursor = 'grabbing'
        Z.cx = pan.cx - ddx / view.ppm
        Z.cy = pan.cy - ddy / view.ppm
        clampPan()
        renderNow()
      }
      return
    }
    if (!drag) {
      if (ui.cutMode) {
        cv.style.cursor = ui.cutPan ? 'grab' : 'crosshair'
        return
      }
      const hh = view.handle, hb = hit(p)
      cv.style.cursor = hh && !(hb && hb.id === S.sel) && Math.hypot(p.x - hh.x, p.y - hh.y) <= Math.max(hh.r * 1.6, 24 * dpr) ? 'nwse-resize' : hb ? 'pointer' : 'grab'
      return
    }
    const b = selectedButton()
    if (!b) return
    // 탭으로 고르기만 할 때는 시트를 숨기지 않는다
    if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 8 * dpr) setPeek(true)
    const q = toMM(p), m = currentModel()
    b.x = Math.round(Math.max(-m.w / 2, Math.min(m.w / 2, q.x - drag.ox)) * 10) / 10
    b.y = Math.round(Math.max(-m.h / 2, Math.min(m.h / 2, q.y - drag.oy)) * 10) / 10
    overlay.snapHint = null
    const snp = snapToSeam(S, b.x, b.y)
    if (snp) {
      b.x = snp.x
      b.y = snp.y
      overlay.snapHint = snp
    }
    notify()
    renderNow()
  }

  function onCancel(e: PointerEvent) {
    ptrs.delete(e.pointerId)
    if (!ptrs.size) setPeek(false)
    if (ptrs.size < 2) pinch = null
    if (drag) {
      drag = null
      overlay.snapHint = null
      persist()
    }
    if (sizing) {
      setSizing(null)
      persist()
      refresh()
    }
    pan = null
    renderNow()
  }

  function onLostCapture(e: PointerEvent) {
    if (ptrs.has(e.pointerId)) {
      ptrs.delete(e.pointerId)
      if (!ptrs.size) setPeek(false)
      if (ptrs.size < 2) pinch = null
    }
  }

  function onWheel(e: WheelEvent) {
    e.preventDefault()
    const p = ptr(e), f = Math.exp(-(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY) * 0.0018)
    interactPing()
    zoomAt(Z.s * f, p.x, p.y)
    renderNow()
  }

  cv.addEventListener('pointerdown', onDown)
  cv.addEventListener('pointermove', onMove)
  cv.addEventListener('pointerup', endPtr)
  cv.addEventListener('pointercancel', onCancel)
  cv.addEventListener('lostpointercapture', onLostCapture)
  cv.addEventListener('wheel', onWheel, { passive: false })
  return () => {
    cv.removeEventListener('pointerdown', onDown)
    cv.removeEventListener('pointermove', onMove)
    cv.removeEventListener('pointerup', endPtr)
    cv.removeEventListener('pointercancel', onCancel)
    cv.removeEventListener('lostpointercapture', onLostCapture)
    cv.removeEventListener('wheel', onWheel)
  }
}
