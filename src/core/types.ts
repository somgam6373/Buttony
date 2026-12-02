export type Option = readonly [value: string, label: string]

export type CutShape =
  | { k: 'rr'; x: number; y: number; w: number; h: number; r: number }
  | { k: 'c'; x: number; y: number; d: number }

export interface ProductModel {
  id: string
  name: string
  w: number
  h: number
  r: number
  cut: CutShape[]
  lens: { x: number; y: number; d: number }[]
  dots?: { x: number; y: number; d: number; k: 'flash' | 'lidar' | 'mic' }[]
}

export interface Btn {
  id: string
  x: number
  y: number
  shape: string
  size: number
  holes: string
  mat: string
  color: string
  rim: boolean
  thread: boolean
  tc: string
  ts: string
  rot: number
  pat?: string
  pc?: string
  ps?: number
}

export interface PatchOverride {
  type?: string
  base?: string
  acc?: string
  img?: string
  rot?: number
}

export interface PatchSpec {
  base: string
  acc: string
  type: string
  rot: number
  img: string | null
}

export interface Patchwork {
  shape: string
  pal: string
  seed: number
  stitch: boolean
  snap: boolean
  ov: Record<number, PatchOverride>
  base: string
  /** 직접 자르기 선. [x1, y1, x2, y2] (mm, 왼쪽 위 기준) */
  cuts: number[][]
}

export interface StudioState {
  model: string
  custom: { w: number; h: number; r: number }
  mat: string
  color: string
  /** 기종(휴대폰 본체·카메라) 색 */
  devColor: string
  inten: number
  pat: string
  patColor: string
  patScale: number
  /** 케이스 패턴 무늬 사이 빈 간격(mm). 패턴 크기와 따로 조절한다. */
  patGap: number
  stitch: boolean
  bg: string
  buttons: Btn[]
  sel: string | null
  pw: Patchwork
  imgs: Record<string, string>
  selPatch: number | null
}

export interface Pt {
  x: number
  y: number
}
