import type { Btn, PatchOverride, Patchwork, StudioState } from '../core/types'
import { uid } from '../core/random'
import { BTN_COLORS, type ButtonPreset, defaultPatGap, makeButton } from '../domain/catalog'
import { type Design } from '../domain/designs'
import { palette, PW_PRESETS, pwDefaults } from '../domain/patchwork'
import { currentPatchwork, matchButtonColor } from '../domain/patchworkGeometry'
import { forgetImage, preloadImage } from '../render/images'
import { drawScene } from '../render/scene'
import { S, changed, currentModel, edit, refresh, segGo, selectedButton, setCutMode, showTab, toast, ui } from './studio'

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v))

/* ---------- 케이스 ---------- */

export function setDoc<K extends keyof StudioState>(k: K, v: StudioState[K], discrete = false) {
  edit(() => {
    S[k] = v
  }, discrete)
}

export function setPw<K extends keyof Patchwork>(k: K, v: Patchwork[K]) {
  edit(() => {
    S.pw[k] = v
  }, true)
}

/** 미리보기 배경은 문서 내용이 아니라서 되돌리기에 넣지 않는다 */
export function setBackground(v: string) {
  S.bg = v
  changed()
}

export function setCustomSize(k: 'w' | 'h' | 'r', v: number) {
  edit(() => {
    S.custom[k] = Math.max(k === 'r' ? 0 : 40, v)
  })
}

export function choosePattern(k: string) {
  edit(() => {
    S.pat = k
    if (k === 'patch' && S.patScale < 10) S.patScale = 16
    S.patGap = defaultPatGap(k, S.patScale)
  }, true)
  if (k === 'patch') segGo('case', 'pw')
}

export function setPatternScale(v: number) {
  edit(() => {
    S.patScale = v
    if (S.pat === 'patch') resetPatchOverrides()
  })
}

export function shufflePatches() {
  edit(() => {
    S.pw.seed = (S.pw.seed || 1) + 1
    resetPatchOverrides()
  }, true)
}

/* ---------- 단추 ---------- */

export function addPreset(p: ButtonPreset) {
  edit(() => {
    const n = makeButton(p, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10 + 8)
    S.buttons.push(n)
    S.sel = n.id
  }, true)
  showTab('btn')
  toast(p.n + ' 추가')
}

export function setButton<K extends keyof Btn>(k: K, v: Btn[K], discrete = false) {
  const b = selectedButton()
  if (!b) return
  edit(() => {
    b[k] = v
  }, discrete)
}

export function deleteSelected() {
  const b = selectedButton()
  if (!b) return
  edit(() => {
    S.buttons = S.buttons.filter((x) => x.id !== b.id)
    S.sel = null
  }, true)
}

export function duplicateSelected() {
  const b = selectedButton()
  if (!b) return
  edit(() => {
    const n = clone(b)
    n.id = uid()
    n.x += b.size * 0.7
    n.y += b.size * 0.7
    S.buttons.push(n)
    S.sel = n.id
  }, true)
}

export function moveSelectedInStack(toFront: boolean) {
  const b = selectedButton()
  if (!b) return
  edit(() => {
    S.buttons = S.buttons.filter((x) => x.id !== b.id)
    if (toFront) S.buttons.push(b)
    else S.buttons.unshift(b)
  }, true)
}

export function nudgeSelected(dx: number, dy: number) {
  const b = selectedButton()
  if (!b) return
  edit(() => {
    b.x = Math.round((b.x + dx) * 10) / 10
    b.y = Math.round((b.y + dy) * 10) / 10
  })
}

export function clearButtons() {
  if (!S.buttons.length) return
  edit(() => {
    S.buttons = []
    S.sel = null
  }, true)
  toast('단추를 모두 지웠어요. 되돌리기로 복구할 수 있어요.')
}

export function deselect() {
  S.sel = null
  changed()
}

/* ---------- 복사 / 붙여넣기 ---------- */

/** 연속 붙여넣기 때 조금씩 비켜 놓기 위한 마지막 위치 */
let lastPaste: { x: number; y: number } | null = null

export function copySelected(cut: boolean) {
  const b = selectedButton()
  if (!b) return false
  ui.clip = clone(b)
  lastPaste = null
  if (cut) {
    deleteSelected()
    toast('잘라냈어요. Ctrl+V로 붙여넣을 수 있어요')
  } else toast('복사했어요. Ctrl+V로 붙여넣을 수 있어요')
  return true
}

export function paste() {
  const clip = ui.clip
  if (!clip) {
    toast('복사한 단추가 없어요. 단추를 선택하고 Ctrl+C를 누르세요')
    return false
  }
  edit(() => {
    const m = currentModel(), n = clone(clip), a = lastPaste || { x: clip.x, y: clip.y }, st = Math.max(2, clip.size * 0.5)
    const lim = (v: number, half: number) => Math.max(-half, Math.min(half, v))
    n.id = uid()
    n.x = Math.round(lim(a.x + st, m.w / 2) * 10) / 10
    n.y = Math.round(lim(a.y + st, m.h / 2) * 10) / 10
    lastPaste = { x: n.x, y: n.y }
    S.buttons.push(n)
    S.sel = n.id
  }, true)
  toast('붙여넣었어요')
  showTab('btn')
  return true
}

/* ---------- 패치워크 ---------- */

/** 조각 배치가 바뀌면 조각 번호가 달라지므로 조각별 편집을 지운다. edit 안에서 부른다. */
export function resetPatchOverrides() {
  if (S.pw.ov && Object.keys(S.pw.ov).length) toast('조각 배치가 바뀌어서 조각별 편집이 초기화됐어요. 되돌리기로 복구할 수 있어요')
  S.pw.ov = {}
  S.selPatch = null
}

export function choosePatchShape(v: string) {
  if (v === S.pw.shape) return
  const wasCut = S.pw.shape === 'custom' && (S.pw.cuts || []).length
  if (ui.cutMode) setCutMode(false)
  edit(() => {
    S.pw.shape = v
    resetPatchOverrides()
  }, true)
  if (wasCut) toast('직접 자른 조각을 ' + PW_PRESETS.find((x) => x[0] === v)![1] + ' 모양으로 바꿨어요. 되돌리기로 복구할 수 있어요')
}

export function selectedPatchSpec() {
  const g = currentPatchwork(S)
  return g && S.selPatch != null ? g.specs[S.selPatch] : null
}

export function setPatch(o: PatchOverride, discrete = false) {
  const i = S.selPatch
  if (i == null) return
  edit(() => {
    Object.assign((S.pw.ov[i] ||= {}), o)
  }, discrete)
}

export function deselectPatch() {
  S.selPatch = null
  refresh()
}

/** 천 종류를 고른다. '내 사진'은 사진이 없거나 이미 사진 조각이면 사진을 (다시) 고르게 한다. */
export function chooseFabric(type: string) {
  const sp = selectedPatchSpec()
  if (type === 'photo' && (!sp?.img || sp.type === 'photo')) {
    pickPatchPhoto()
    return
  }
  setPatch({ type }, true)
}

export function undoLastCut() {
  if (!(S.pw.cuts || []).length) return
  edit(() => {
    S.pw.cuts = S.pw.cuts.slice(0, -1)
    S.selPatch = null
  }, true)
}

export function clearCuts() {
  if (!(S.pw.cuts || []).length && (S.pw.base || 'blank') === 'blank') return
  edit(() => {
    S.pw.cuts = []
    S.pw.base = 'blank'
    S.selPatch = null
    resetPatchOverrides()
  }, true)
  toast('빈 판으로 돌렸어요. 되돌리기로 복구할 수 있어요')
}

export function setCutBase(base: string) {
  if ((S.pw.base || 'blank') === base) return
  edit(() => {
    S.pw.base = base
    resetPatchOverrides()
  }, true)
}

/** 어떤 조각도 쓰지 않는 사진을 지운다. 사진은 data URL이라 크다. */
function cleanImages() {
  const used = new Set(Object.values(S.pw.ov || {}).map((o) => o?.img).filter(Boolean))
  for (const id of Object.keys(S.imgs || {})) {
    if (!used.has(id)) {
      delete S.imgs[id]
      forgetImage(id)
    }
  }
}

export function resetPatch() {
  const i = S.selPatch
  if (i == null) return
  edit(() => {
    delete S.pw.ov[i]
    cleanImages()
  }, true)
  toast('이 조각을 원래대로 돌렸어요')
}

/** 패치워크면 그 색 조합, 아니면 케이스 색·무늬 색과 단추 견본 색에서 고른다 */
function matchPalette(g: unknown) {
  return g ? palette(S.pw.pal) : [S.color, ...(S.pat !== 'none' ? [S.patColor] : []), ...BTN_COLORS]
}

export function matchAllButtons() {
  if (!S.buttons.length) {
    toast('맞출 단추가 없어요')
    return
  }
  const g = currentPatchwork(S)
  edit(() => {
    const m = currentModel(), pal = matchPalette(g)
    S.buttons.forEach((b, i) => matchButtonColor(b, i, g, m, pal, S.color))
  }, true)
  toast('단추 ' + S.buttons.length + '개의 색을 케이스에 맞췄어요')
}

export function matchSelectedButton() {
  const g = currentPatchwork(S), b = selectedButton()
  if (!b) return
  edit(() => matchButtonColor(b, S.buttons.indexOf(b), g, currentModel(), matchPalette(g), S.color), true)
  toast('이 단추 색을 맞췄어요')
}

/** 파일 선택 창을 열어 고른 사진으로 선택한 조각을 채운다. */
export function pickPatchPhoto() {
  const inp = document.createElement('input')
  inp.type = 'file'
  inp.accept = 'image/*'
  inp.onchange = () => {
    const f = inp.files?.[0]
    if (f) fillPatchWithPhoto(f)
  }
  inp.click()
}

function fillPatchWithPhoto(f: File) {
  if (S.selPatch == null) {
    toast('먼저 미리보기에서 조각을 누르세요')
    return
  }
  const rd = new FileReader()
  rd.onload = () => {
    const im = new Image()
    im.onload = () => {
      // 상태에 data URL로 저장되므로 작게 줄인다
      const mx = 360, sc = Math.min(1, mx / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas')
      c.width = Math.max(1, Math.round(im.naturalWidth * sc))
      c.height = Math.max(1, Math.round(im.naturalHeight * sc))
      c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height)
      let url: string
      try {
        url = c.toDataURL('image/jpeg', 0.82)
      } catch {
        toast('사진을 불러오지 못했어요')
        return
      }
      const id = 'img' + Date.now().toString(36)
      S.imgs[id] = url
      void preloadImage(id, url).then(() => {
        setPatch({ type: 'photo', img: id }, true)
        cleanImages()
        toast('사진으로 채웠어요')
      })
    }
    im.onerror = () => toast('이 파일은 사진으로 쓸 수 없어요. JPG나 PNG를 골라 주세요')
    im.src = rd.result as string
  }
  rd.readAsDataURL(f)
}

/* ---------- 시안 / 내보내기 ---------- */

export function applyDesign(d: Design) {
  edit(() => {
    const st = d.build(S.color)
    S.mat = st.mat
    S.color = st.color
    S.inten = st.inten ?? 80
    S.pat = st.pat || 'none'
    S.patColor = st.patColor || '#F4F1EA'
    S.patScale = st.patScale || 8
    S.patGap = defaultPatGap(S.pat, S.patScale)
    if (st.pw) S.pw = { ...pwDefaults(), ...clone(st.pw) }
    S.selPatch = null
    S.stitch = !!st.stitch
    S.buttons = st.buttons
    S.sel = null
  }, true)
  toast('디자인을 적용했어요: ' + d.n)
}

export function savePng() {
  const m = currentModel(), ppm = 14, pad = 24
  const c = document.createElement('canvas')
  c.width = Math.round(m.w * ppm + pad * 2)
  c.height = Math.round(m.h * ppm + pad * 2)
  drawScene(c.getContext('2d')!, S, ppm, pad, pad, { shadow: false })
  c.toBlob((blob) => {
    if (!blob) {
      toast('이미지를 만들지 못했어요')
      return
    }
    const a = document.createElement('a'), u = URL.createObjectURL(blob)
    a.href = u
    a.download = 'button-case-' + m.id + '.png'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(u), 2000)
    toast('저장했어요')
  }, 'image/png')
}
