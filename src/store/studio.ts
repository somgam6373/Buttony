import { useSyncExternalStore } from 'react'
import type { Btn, ProductModel, StudioState } from '../core/types'
import { PRESETS, defaultPatGap, makeButton } from '../domain/catalog'
import { resolveModel } from '../domain/models'
import { pwDefaults } from '../domain/patchwork'
import { setImageSource } from '../render/images'
import { setRedrawHandler } from '../render/redraw'

/*
 * 앱 상태 저장소.
 * S: 문서 상태. 되돌리기 스냅샷과 localStorage 저장 대상이다. 변경은 제자리 수정(mutate) 후 알림.
 * ui: 세션 상태. 저장하지 않는다.
 */

const KEY = 'button-case-studio-v1'

function defaultButtons(): Btn[] {
  const b = [makeButton(PRESETS[0], 16, -56), makeButton(PRESETS[3], -12, -10), makeButton(PRESETS[1], 17, 20), makeButton(PRESETS[2], -8, 44), makeButton(PRESETS[4], 18, 57), makeButton(PRESETS[6], -22, 66)]
  b[0].size = 11
  b[5].size = 10
  return b
}

function loadState(): StudioState {
  const s: StudioState = { model: 'ip16pro', custom: { w: 72, h: 150, r: 12 }, mat: 'silicone', color: '#2E4057', devColor: '#3A3D44', inten: 80, pat: 'none', patColor: '#F4F1EA', patScale: 8, patGap: 8, stitch: false, bg: 'light', buttons: [], sel: null, pw: pwDefaults(), imgs: {}, selPatch: null }
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (o && Array.isArray(o.buttons) && o.model) Object.assign(s, o)
    else s.buttons = defaultButtons()
  } catch {
    s.buttons = defaultButtons()
  }
  // 저장된 값이 예전 형식이거나 손상됐을 수 있다
  s.pw = { ...pwDefaults(), ...(s.pw && typeof s.pw === 'object' ? s.pw : {}) }
  if (!s.pw.ov || typeof s.pw.ov !== 'object') s.pw.ov = {}
  if (!s.imgs || typeof s.imgs !== 'object') s.imgs = {}
  if (!(typeof s.patGap === 'number' && s.patGap >= 0 && s.patGap <= 30)) s.patGap = defaultPatGap(s.pat, s.patScale)
  if (typeof s.devColor !== 'string' || !/^#[0-9a-f]{6}$/i.test(s.devColor)) s.devColor = '#3A3D44'
  s.selPatch = null
  return s
}

export const S: StudioState = loadState()

export type Tab = 'case' | 'btn' | 'ex' | 'dsg'
export type SegPane = 'case' | 'btn'

function storedSeg(pane: SegPane): string | null {
  try {
    return localStorage.getItem('bcs-seg-' + pane)
  } catch {
    return null
  }
}

/** 세로 화면 설정 시트 높이 단계. min이면 접힘(가로 화면에서도 숨김). */
export type SheetLevel = 'min' | 'mid' | 'max'
export const SHEET_LEVELS: SheetLevel[] = ['min', 'mid', 'max']

function storedSheet(): SheetLevel {
  try {
    const v = localStorage.getItem('bcs-sheet-level')
    return SHEET_LEVELS.includes(v as SheetLevel) ? (v as SheetLevel) : 'mid'
  } catch {
    return 'mid'
  }
}

export const ui = {
  tab: 'case' as Tab,
  sheet: storedSheet(),
  /** 캔버스에서 단추를 끌거나 확대하는 동안 세로 화면 시트를 잠시 숨긴다 */
  peek: false,
  seg: { case: storedSeg('case'), btn: storedSeg('btn') } as Record<SegPane, string | null>,
  cutMode: false,
  /** 자르기 모드에서 한 손가락 끌기로 자르는 대신 화면을 옮긴다 */
  cutPan: false,
  /** 미리보기에서 탭하면 뜨는 색 카드. case: 케이스(패치워크 아닐 때), dev: 카메라를 탭한 기종 색 */
  caseCard: '' as '' | 'case' | 'dev',
  toast: '',
  toastOn: false,
  clip: null as Btn | null,
}

/* ---------- 구독 ---------- */

const listeners = new Set<() => void>()
let version = 0

export function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/** 상태를 바꾼 뒤 화면(React와 캔버스)에 알린다. */
export function notify() {
  version++
  listeners.forEach((fn) => fn())
}

/** 컴포넌트가 상태 변경 때마다 다시 그려지게 한다. */
export function useStudio() {
  useSyncExternalStore(subscribe, () => version)
  return S
}

setImageSource((id) => S.imgs[id])
setRedrawHandler(notify)

/* ---------- 되돌리기와 저장 ---------- */

export const undoStack: string[] = []
let lastPush = 0
let saveTimer = 0

export const snapshot = () => JSON.stringify(S)

export function pushUndo() {
  const s = snapshot()
  if (undoStack.length && undoStack[undoStack.length - 1] === s) return
  undoStack.push(s)
  if (undoStack.length > 80) undoStack.shift()
  lastPush = performance.now()
}

/**
 * 상태를 바꾸는 표준 경로. discrete가 아니면 0.8초 안의 연속 변경(슬라이더 등)을 되돌리기 한 번으로 묶는다.
 */
export function edit(fn: () => void, discrete = false) {
  const now = performance.now()
  if (discrete || now - lastPush > 800) pushUndo()
  lastPush = now
  fn()
  changed()
}

export function undo() {
  const s = undoStack.pop()
  if (!s) return
  Object.assign(S, JSON.parse(s))
  lastPush = 0
  changed()
}

export function persist() {
  clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => {
    try {
      localStorage.setItem(KEY, snapshot())
    } catch {
      // 저장 공간이 꽉 찼거나 막혀 있어도 편집은 계속할 수 있다
    }
  }, 300)
}

/** 상태 규칙을 맞추고 화면에 알린다. 저장은 하지 않는다. */
export function refresh() {
  if (S.pat !== 'patch') {
    S.selPatch = null
    if (ui.cutMode) setCutMode(false)
  }
  notify()
}

export function changed() {
  refresh()
  persist()
}

/* ---------- 조회 ---------- */

export const currentModel = (): ProductModel => resolveModel(S)
export const selectedButton = (): Btn | null => S.buttons.find((b) => b.id === S.sel) ?? null
/** 케이스·기종 색 카드가 지금 보이는지 */
export const caseCardOpen = () => S.sel == null && !ui.cutMode && (ui.caseCard === 'dev' || (ui.caseCard === 'case' && S.pat !== 'patch'))

/* ---------- 세션 상태 ---------- */

let toastTimer = 0
export function toast(text: string) {
  ui.toast = text
  ui.toastOn = true
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    ui.toastOn = false
    notify()
  }, 2200)
  notify()
}

/** 자르기 모드에 들어갈 때의 상태. 아무것도 자르지 않고 나오면 이 상태로 되돌린다. */
let cutEnterSnap: string | null = null

export function setCutMode(on: boolean) {
  on = on && S.pat === 'patch'
  const was = ui.cutMode
  if (on && !was && S.pw.shape !== 'custom') {
    cutEnterSnap = snapshot()
    edit(() => {
      S.pw.base = 'blank'
      S.pw.cuts = []
      S.pw.shape = 'custom'
      S.pw.ov = {}
      S.selPatch = null
    }, true)
  } else if (on && !was) cutEnterSnap = null
  ui.cutMode = on
  if (!on && was && cutEnterSnap && S.pw.shape === 'custom' && !(S.pw.cuts || []).length && (S.pw.base || 'blank') === 'blank') {
    Object.assign(S, JSON.parse(cutEnterSnap))
    if (undoStack.length && undoStack[undoStack.length - 1] === cutEnterSnap) undoStack.pop()
    changed()
  }
  if (!on) {
    cutEnterSnap = null
    ui.cutPan = false
  }
  if (ui.cutMode) {
    S.sel = null
    S.selPatch = null
  }
  refresh()
}

export function showTab(tab: Tab) {
  // 단추 탭은 편집 화면이 바로 보이도록, 고른 단추가 없으면 맨 위(마지막에 놓인) 단추를 고른다
  if (tab === 'btn' && S.sel == null && S.buttons.length) S.sel = S.buttons[S.buttons.length - 1].id
  ui.tab = tab
  if (ui.sheet === 'min') setSheet('mid')
  else notify()
}

/** 이미 열린 탭을 다시 누르면 설정 시트를 접었다 편다 */
export function toggleTab(tab: Tab) {
  if (ui.tab === tab) setSheet(ui.sheet === 'min' ? 'mid' : 'min')
  else showTab(tab)
}

export function toggleCutPan() {
  ui.cutPan = !ui.cutPan
  notify()
}

export function setSheet(lv: SheetLevel) {
  ui.sheet = lv
  try {
    localStorage.setItem('bcs-sheet-level', lv)
  } catch {
    // 저장 못 해도 이번 세션에는 적용된다
  }
  notify()
}

export function setPeek(on: boolean) {
  if (ui.peek === on) return
  ui.peek = on
  notify()
}

export function segGo(pane: SegPane, key: string) {
  ui.seg[pane] = key
  try {
    localStorage.setItem('bcs-seg-' + pane, key)
  } catch {
    // 저장 못 해도 이번 세션에는 적용된다
  }
  notify()
}
