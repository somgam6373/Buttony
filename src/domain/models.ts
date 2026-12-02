import type { ProductModel, StudioState } from '../core/types'

/** 치수와 카메라 위치는 근사값이다. 제작 전 업체 템플릿으로 맞춰야 한다. */
export const MODELS: ProductModel[] = [
  { id: 'ip16', name: 'iPhone 16', w: 71.6, h: 147.6, r: 12, cut: [{ k: 'rr', x: 5, y: 5, w: 22, h: 40, r: 11 }], lens: [{ x: 16, y: 15.5, d: 13.5 }, { x: 16, y: 34.5, d: 13.5 }] },
  { id: 'ip16pro', name: 'iPhone 16 Pro', w: 71.5, h: 149.6, r: 12, cut: [{ k: 'rr', x: 5, y: 5, w: 37, h: 37, r: 10 }], lens: [{ x: 14.2, y: 14.2, d: 15.6 }, { x: 14.2, y: 32.8, d: 15.6 }, { x: 31.3, y: 23.5, d: 15.6 }], dots: [{ x: 34.6, y: 9.6, d: 5, k: 'flash' }, { x: 34.6, y: 37.4, d: 4.6, k: 'lidar' }, { x: 24.6, y: 8.6, d: 1.3, k: 'mic' }] },
  { id: 'ip16promax', name: 'iPhone 16 Pro Max', w: 77.6, h: 163, r: 13, cut: [{ k: 'rr', x: 5, y: 5, w: 39, h: 39, r: 11 }], lens: [{ x: 15, y: 15, d: 16.6 }, { x: 15, y: 34.6, d: 16.6 }, { x: 33, y: 24.8, d: 16.6 }], dots: [{ x: 36.6, y: 10, d: 5.2, k: 'flash' }, { x: 36.6, y: 39.6, d: 4.8, k: 'lidar' }, { x: 26, y: 9, d: 1.3, k: 'mic' }] },
  { id: 's25', name: 'Galaxy S25', w: 70.5, h: 146.9, r: 10, cut: [{ k: 'c', x: 11, y: 12, d: 12 }, { k: 'c', x: 11, y: 28, d: 12 }, { k: 'c', x: 11, y: 44, d: 12 }], lens: [{ x: 11, y: 12, d: 8.5 }, { x: 11, y: 28, d: 8.5 }, { x: 11, y: 44, d: 8.5 }] },
  { id: 's25u', name: 'Galaxy S25 Ultra', w: 77.6, h: 162.8, r: 8, cut: [{ k: 'c', x: 11.5, y: 12, d: 12 }, { k: 'c', x: 11.5, y: 27, d: 12 }, { k: 'c', x: 11.5, y: 42, d: 12 }, { k: 'c', x: 11.5, y: 57, d: 12 }], lens: [{ x: 11.5, y: 12, d: 8.5 }, { x: 11.5, y: 27, d: 8.5 }, { x: 11.5, y: 42, d: 8.5 }, { x: 11.5, y: 57, d: 8.5 }] },
  { id: 'ip16plus', name: 'iPhone 16 Plus', w: 77.8, h: 160.9, r: 13, cut: [{ k: 'rr', x: 5, y: 5, w: 23, h: 42, r: 11.5 }], lens: [{ x: 16.5, y: 16, d: 14 }, { x: 16.5, y: 36, d: 14 }] },
  { id: 'ip15', name: 'iPhone 15', w: 71.6, h: 147.6, r: 12, cut: [{ k: 'rr', x: 5, y: 5, w: 33, h: 33, r: 9 }], lens: [{ x: 14, y: 14, d: 13.5 }, { x: 29, y: 29, d: 13.5 }], dots: [{ x: 30, y: 12, d: 4.5, k: 'flash' }] },
  { id: 'ip15pro', name: 'iPhone 15 Pro', w: 70.6, h: 146.6, r: 12, cut: [{ k: 'rr', x: 5, y: 5, w: 36, h: 36, r: 10 }], lens: [{ x: 14, y: 14, d: 15 }, { x: 14, y: 32, d: 15 }, { x: 30.5, y: 23, d: 15 }], dots: [{ x: 34, y: 9.5, d: 4.8, k: 'flash' }, { x: 34, y: 36.5, d: 4.4, k: 'lidar' }] },
  { id: 'ipse3', name: 'iPhone SE (3세대)', w: 67.3, h: 138.4, r: 9, cut: [{ k: 'rr', x: 6, y: 6, w: 10, h: 18, r: 5 }], lens: [{ x: 11, y: 11, d: 7.5 }], dots: [{ x: 11, y: 19.5, d: 3, k: 'flash' }] },
  { id: 's25p', name: 'Galaxy S25+', w: 75.8, h: 158.4, r: 10, cut: [{ k: 'c', x: 11.5, y: 12.5, d: 12.5 }, { k: 'c', x: 11.5, y: 29, d: 12.5 }, { k: 'c', x: 11.5, y: 45.5, d: 12.5 }], lens: [{ x: 11.5, y: 12.5, d: 9 }, { x: 11.5, y: 29, d: 9 }, { x: 11.5, y: 45.5, d: 9 }] },
  { id: 'a55', name: 'Galaxy A55', w: 77.4, h: 161.1, r: 11, cut: [{ k: 'c', x: 12, y: 13, d: 13 }, { k: 'c', x: 12, y: 30, d: 13 }, { k: 'c', x: 12, y: 47, d: 13 }], lens: [{ x: 12, y: 13, d: 9 }, { x: 12, y: 30, d: 9 }, { x: 12, y: 47, d: 9 }] },
  { id: 'ipadmini', name: 'iPad mini', w: 134.8, h: 195.4, r: 18, cut: [{ k: 'c', x: 12, y: 12, d: 11 }], lens: [{ x: 12, y: 12, d: 8 }] },
  { id: 'ipadair11', name: 'iPad Air 11"', w: 178.5, h: 247.6, r: 18, cut: [{ k: 'c', x: 13, y: 13, d: 12 }], lens: [{ x: 13, y: 13, d: 8.5 }] },
  { id: 'airpodspro', name: 'AirPods Pro 케이스', w: 60.6, h: 45.2, r: 20, cut: [], lens: [] },
  { id: 'budspro', name: 'Galaxy Buds 케이스', w: 58.9, h: 48.7, r: 22, cut: [], lens: [] },
  { id: 'custom', name: '직접 입력', w: 72, h: 150, r: 12, cut: [], lens: [] },
]

/** 기종 고르기 목록의 묶음과 보이는 순서. '직접 입력'은 묶음 밖 맨 아래에 둔다. */
export const MODEL_GROUPS: [label: string, ids: string[]][] = [
  ['휴대폰', ['ip16', 'ip16plus', 'ip16pro', 'ip16promax', 'ip15', 'ip15pro', 'ipse3', 's25', 's25p', 's25u', 'a55']],
  ['태블릿', ['ipadmini', 'ipadair11']],
  ['이어폰 케이스', ['airpodspro', 'budspro']],
]

export function findModel(id: string): ProductModel {
  return MODELS.find((m) => m.id === id) ?? MODELS[1]
}

export function resolveModel(s: Pick<StudioState, 'model' | 'custom'>): ProductModel {
  const m = findModel(s.model)
  if (m.id === 'custom') return { id: 'custom', name: '직접 입력', w: s.custom.w, h: s.custom.h, r: s.custom.r, cut: [], lens: [] }
  return m
}
