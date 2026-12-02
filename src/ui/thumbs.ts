import type { Btn, PatchSpec, StudioState } from '../core/types'
import { TAU } from '../core/path'
import { defaultPatGap, makeButton, MATS, type ButtonPreset } from '../domain/catalog'
import { designState, type Design } from '../domain/designs'
import { resolveModel } from '../domain/models'
import { drawButton } from '../render/button'
import { caseOptions, drawCaseImage, type CaseOptions } from '../render/case'
import { imgFor } from '../render/images'
import { fillPatch } from '../render/patchFill'
import { drawScene } from '../render/scene'

/*
 * 고르기 버튼에 들어가는 작은 미리보기 그림들.
 * opts 함수는 그림에 쓰는 값만 돌려준다. Thumb의 drawKey로 써서 값이 바뀔 때만 다시 그린다.
 */

const SWATCH_GEO = { w: 16.8, h: 16.8, r: 3.2, cut: [] }

export const caseMatOpts = (s: StudioState, mat: string) => caseOptions(s, { mat, pat: 'none', stitch: !!MATS[mat]?.stitch })
export const casePatOpts = (s: StudioState, pat: string) => caseOptions(s, { pat, patScale: 3.2, patGap: defaultPatGap(pat, 3.2), stitch: false })
/** 지금 패치워크 설정에서 조각 모양만 바꾼 견본. 직접 자른 선과 조각별 수정은 빼고 그린다. */
export const pwShapeOpts = (s: StudioState, shape: string) => caseOptions(s, { pat: 'patch', patScale: 3.2, stitch: false, pw: { ...s.pw, shape, ov: {}, cuts: [] } })

/** 96px 케이스 견본 */
export function drawCaseSwatch(g: CanvasRenderingContext2D, o: CaseOptions) {
  g.fillStyle = '#B8BDC6'
  g.fillRect(0, 0, 96, 96)
  drawCaseImage(g, SWATCH_GEO, 5, 6, 6, o)
}

/** 패치워크 천 견본. 사진이 아직 없으면 사진 아이콘을 그린다. */
export function drawFabric(g: CanvasRenderingContext2D, size: number, type: string, sp: PatchSpec) {
  if (type === 'photo' && !imgFor(sp.img)) {
    const k = size / 88
    g.scale(k, k)
    g.fillStyle = '#E3E7EE'
    g.fillRect(0, 0, 88, 88)
    g.strokeStyle = '#5B6675'
    g.lineWidth = 4
    g.strokeRect(20, 28, 48, 34)
    g.beginPath()
    g.arc(44, 45, 9, 0, TAU)
    g.stroke()
    g.fillStyle = '#5B6675'
    g.fillRect(32, 22, 14, 7)
    return
  }
  fillPatch(g, [[0, 0], [size, 0], [size, size], [0, size]], { ...sp, type }, size / 2)
}

/** 96px 단추 무늬 견본. 선택한 단추에 무늬만 바꿔 그린다. */
export function drawButtonPattern(g: CanvasRenderingContext2D, b: Btn, pat: string) {
  g.fillStyle = '#8F98A6'
  g.fillRect(0, 0, 96, 96)
  g.translate(48, 48)
  drawButton(g, { ...b, pat, ps: 6, rot: 0, x: 0, y: 0 }, 38, true)
}

/** 300×360 시안 미리보기 */
export function drawDesign(g: CanvasRenderingContext2D, d: Design, base: StudioState) {
  const st = designState(d, base), m = resolveModel(st), th = m.h, ppm = Math.min(268 / m.w, 328 / th)
  g.fillStyle = '#E3E7EE'
  g.fillRect(0, 0, 300, 360)
  drawScene(g, st, ppm, (300 - m.w * ppm) / 2, (360 - th * ppm) / 2, { shadow: false })
}

/** 128px 예시 단추 */
export function drawPreset(g: CanvasRenderingContext2D, p: ButtonPreset) {
  g.fillStyle = '#8F98A6'
  g.fillRect(0, 0, 128, 128)
  g.translate(64, 64)
  drawButton(g, makeButton(p, 0, 0), Math.min(54, p.size * 3), true)
}
