import type { Btn, Patchwork, StudioState } from '../core/types'
import { TAU } from '../core/path'
import { uid } from '../core/random'
import { defaultPatGap } from './catalog'
import { pwDefaults } from './patchwork'
import { autoButtons, type AutoStyle } from './patchworkGeometry'

export interface DesignResult {
  mat: string
  color: string
  inten?: number
  pat?: string
  patColor?: string
  patScale?: number
  pw?: Partial<Patchwork>
  stitch?: boolean
  buttons: Btn[]
}

export interface Design {
  n: string
  d: string
  /** caseColor: 단추 색 맞춤에서 조각을 못 찾을 때 기준으로 쓰는 현재 케이스 색 */
  build(caseColor: string): DesignResult
}

const C_T = '#C8643C', C_N = '#2E4057', C_M = '#E0A526', C_S = '#8FA98B', C_C = '#F7F2E8'

type BtOpts = Partial<Pick<Btn, 'shape' | 'holes' | 'rim' | 'thread' | 'ts'>>
function bt(x: number, y: number, size: number, mat: string, color: string, tc: string, o: BtOpts = {}): Btn {
  return {
    id: uid(), x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, shape: o.shape || 'round', size: Math.round(size * 2) / 2, holes: o.holes || '4',
    mat, color, rim: o.rim === undefined ? true : o.rim, thread: o.thread === undefined ? true : o.thread, tc, ts: o.ts || 'x', rot: 0,
  }
}

interface Rect { x0: number; x1: number; y0: number; y1: number }

function ringPoints(n: number, R: Rect): [number, number][] {
  const cx = (R.x0 + R.x1) / 2, cy = (R.y0 + R.y1) / 2, rr = Math.min((R.x1 - R.x0) / 2, (R.y1 - R.y0) / 2)
  return Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (i / n) * TAU
    return n === 1 ? [cx, cy] : [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]
  })
}

/** 오른쪽 아래 모서리에 해바라기 씨 배열로 모은다. */
function clusterPoints(n: number, R: Rect): [number, number][] {
  const hw = (R.x1 - R.x0) / 2, hh = (R.y1 - R.y0) / 2, bx = R.x1 - hw * 0.3, by = R.y1 - hh * 0.22
  return Array.from({ length: n }, (_, i) => {
    const a = i * 2.39996, d = Math.min(hw, hh) * 0.7 * Math.sqrt((i + 0.5) / n)
    return [Math.max(R.x0, Math.min(R.x1, bx + d * Math.cos(a))), Math.max(R.y0, Math.min(R.y1, by + d * Math.sin(a)))]
  })
}

function patchworkDesign(n: string, d: string, mat: string, color: string, scale: number, pw: Partial<Patchwork>, kind: string, count: number, styles: AutoStyle[], anchor?: [number, number]): Design {
  return {
    n, d,
    build(caseColor) {
      const cfg = { ...pwDefaults(), ...pw }
      return { mat, color, pat: 'patch', patScale: scale, pw: cfg, buttons: autoButtons('ip16pro', scale, cfg, count, kind, styles, caseColor, anchor) }
    },
  }
}

export const DESIGNS: Design[] = [
  { n: '패치워크 · 빈티지 정사각', d: '이음선이 만나는 자리마다 단추', build: () => ({ mat: 'linen', color: '#E8DCC2', pat: 'patch', patScale: 18, pw: { shape: 'square', pal: 'vintage', seed: 3, stitch: true }, buttons: [bt(-17.75, -2.8, 11, 'wood', '#B08457', C_C, { ts: 'x' }), bt(18.25, -2.8, 11, 'gloss', C_C, C_T), bt(0.25, 15.2, 13, 'gloss', C_N, '#E8DCC2'), bt(-17.75, 33.2, 11, 'pearl', '#EDE7E0', C_T, { holes: '2' }), bt(18.25, 33.2, 11, 'gloss', C_M, C_N), bt(0.25, 51.2, 9, 'metal', '#D4AF37', '#F4F1EA', { holes: 'shank', thread: false })] }) },
  patchworkDesign('패치워크 · 파스텔 육각', '육각 조각 가운데 꽃 단추', 'linen', '#F4D9C6', 15, { shape: 'hex', pal: 'pastel', seed: 4 }, 'cent', 6, [{ shape: 'flower', size: 10, mat: 'matte' }, { shape: 'round', size: 8, mat: 'gloss', holes: '2' }, { shape: 'heart', size: 9, mat: 'gloss', holes: '2' }]),
  patchworkDesign('패치워크 · 데님 삼각', '데님 삼각 조각에 금속 단추', 'linen', '#3D5F8A', 18, { shape: 'tri', pal: 'denim', seed: 2 }, 'vert', 6, [{ size: 10, mat: 'metal', color: '#C0C4CC', holes: 'shank', thread: false }, { size: 11, mat: 'gloss' }, { size: 9, mat: 'metal', color: '#B87333', holes: 'shank', thread: false }]),
  patchworkDesign('패치워크 · 비비드 자유형', '크레이지 퀼트에 하트·별 단추', 'silicone', '#2E294E', 20, { shape: 'crazy', pal: 'vivid', seed: 5 }, 'vert', 7, [{ shape: 'heart', size: 10, holes: '2' }, { size: 9 }, { shape: 'star', size: 10, holes: '0', thread: false }, { shape: 'flower', size: 9, mat: 'matte' }]),
  patchworkDesign('패치워크 · 모노 벽돌', '벽돌 조각 이음선에 자개 단추', 'leather', '#3A3D44', 16, { shape: 'brick', pal: 'mono', seed: 2 }, 'mid', 6, [{ size: 9, mat: 'pearl', color: '#EDE7E0', holes: '2' }, { size: 11, mat: 'matte' }]),
  { n: '폰케이스 · 흩뿌린 단추', d: '크기와 색이 다른 단추를 자유롭게', build: () => ({ mat: 'silicone', color: '#F1E7D4', buttons: [bt(17.9, -57.2, 16.5, 'gloss', C_T, C_C), bt(-16, -13.2, 25, 'gloss', C_N, '#E8DCC4'), bt(18.7, -17, 14.5, 'gloss', C_M, C_N), bt(2.8, 17.9, 18.5, 'gloss', C_S, C_N), bt(-20.4, 38.5, 13, 'gloss', C_T, C_C), bt(19.8, 42.9, 22, 'gloss', C_C, C_T), bt(-3.3, 61, 11, 'gloss', C_N, '#E8DCC4')] }) },
  { n: '폰케이스 · 큰 단추 하나', d: '단추 하나만 크게, 스티치 테두리', build: () => ({ mat: 'silicone', color: '#22304A', stitch: true, buttons: [bt(0, 12, 52, 'gloss', '#F1E8D6', C_T)] }) },
  { n: '폰케이스 · 단추 줄', d: '셔츠 단추처럼 세로로 한 줄', build: () => ({ mat: 'silicone', color: '#A9BFA3', buttons: [-14, 5, 24, 43, 62].map((y, i) => bt(0, y, i < 4 ? 12 : 10, 'gloss', C_C, i % 2 ? C_T : C_N)) }) },
  {
    n: '폰케이스 · 단추 리스', d: '파스텔 바탕에 단추를 동그랗게', build: () => {
      const cols = [C_C, C_T, C_M, C_S]
      const b = ringPoints(9, { x0: -27, x1: 27, y0: -12, y1: 42 }).map((p, i) => bt(p[0], p[1], 9, 'gloss', cols[i % 4], i % 4 === 0 ? C_T : C_N))
      b.push(bt(0, 15, 14, 'gloss', '#D7263D', C_C, { shape: 'heart', holes: '2' }))
      return { mat: 'silicone', color: '#E9A6B8', buttons: b }
    },
  },
  {
    n: '폰케이스 · 체크 + 모서리', d: '체크 케이스 아래쪽에 단추를 모아서', build: () => {
      const cols = [C_N, C_T, C_M]
      return { mat: 'silicone', color: '#F4F1EA', pat: 'check', patColor: '#8DB7D8', patScale: 6, buttons: clusterPoints(7, { x0: -26, x1: 26, y0: -18, y1: 64 }).map((p, i) => bt(p[0], p[1], 10 + (i % 3) * 3, 'gloss', cols[i % 3], C_C)) }
    },
  },
  patchworkDesign('패치워크 · 파스텔 정사각', '정사각 조각 가운데 꽃·하트 단추', 'linen', '#F6C6D0', 16, { shape: 'square', pal: 'pastel', seed: 6 }, 'cent', 7, [{ shape: 'flower', size: 9, mat: 'matte' }, { shape: 'heart', size: 8, holes: '2' }, { size: 8, mat: 'pearl', color: '#EDE7E0', holes: '2' }]),
  patchworkDesign('패치워크 · 빈티지 벽돌', '벽돌 이음선에 나무 단추', 'linen', '#E8DCC2', 15, { shape: 'brick', pal: 'vintage', seed: 9 }, 'mid', 7, [{ size: 9, mat: 'wood', color: '#B08457' }, { size: 8, mat: 'wood', color: '#8A5A35', holes: '2' }]),
  patchworkDesign('패치워크 · 모노 육각', '육각 꼭짓점마다 은색 단추', 'leather', '#1F2430', 14, { shape: 'hex', pal: 'mono', seed: 1 }, 'vert', 8, [{ size: 7, mat: 'metal', color: '#C0C4CC', holes: 'shank', thread: false }, { size: 8, mat: 'pearl', color: '#EDE7E0', holes: '2' }]),
  {
    n: '폰케이스 · 도트와 하트', d: '도트 바탕에 하트 단추를 흩뿌려', build: () => {
      const pts: [number, number][] = [[16, -50], [-12, -8], [18, 6], [-18, 30], [10, 40], [-4, 62]]
      return { mat: 'silicone', color: '#F6C6D0', pat: 'dot', patColor: '#FFFFFF', patScale: 7, buttons: pts.map(([x, y], i) => bt(x, y, 10 + (i % 2) * 3, 'gloss', i % 3 ? '#D7263D' : C_C, C_C, { shape: 'heart', holes: '2' })) }
    },
  },
  { n: '폰케이스 · 줄무늬 셔츠', d: '세로줄 바탕에 셔츠 단추 한 줄', build: () => ({ mat: 'silicone', color: '#F4F1EA', pat: 'stripe', patColor: '#8DB7D8', patScale: 6, buttons: [-30, -10, 10, 30, 50].map((y) => bt(0, y, 9, 'pearl', '#F6F0EA', '#8DB7D8', { holes: '4' })) }) },
  { n: '폰케이스 · 대리석 골드', d: '대리석 위 사선으로 금속 단추', build: () => ({ mat: 'gloss', color: '#EDE7E0', pat: 'marble', patColor: '#9AA5AD', patScale: 10, buttons: [[-20, 0, 9], [-8, 18, 12], [6, 36, 15], [20, 56, 10]].map(([x, y, sz]) => bt(x, y, sz, 'metal', '#D4AF37', C_C, { holes: 'shank', thread: false })) }) },
  {
    n: '폰케이스 · 원목 숲', d: '원목 케이스 아래쪽에 나무 단추를 모아서', build: () => {
      const cols = ['#B08457', '#8A5A35', '#6B4426']
      return { mat: 'wood', color: '#C69C6D', buttons: clusterPoints(8, { x0: -26, x1: 26, y0: -10, y1: 64 }).map((p, i) => bt(p[0], p[1], 9 + (i % 3) * 3, 'wood', cols[i % 3], '#F4F1EA', { ts: i % 2 ? 'par' : 'x' })) }
    },
  },
  {
    n: '폰케이스 · 밤하늘 별', d: '남색 바탕에 별 단추를 동그랗게', build: () => {
      const b = ringPoints(8, { x0: -24, x1: 24, y0: -4, y1: 44 }).map((p, i) => bt(p[0], p[1], i % 2 ? 8 : 10, 'metal', i % 2 ? '#C0C4CC' : '#D4AF37', C_C, { shape: 'star', holes: '0', thread: false, rim: false }))
      b.push(bt(0, 20, 16, 'pearl', '#F6F0EA', C_C, { holes: '0', thread: false }))
      return { mat: 'silicone', color: '#1F3350', buttons: b }
    },
  },
]

/** 시안을 적용했을 때의 상태. 미리보기 썸네일에 쓴다. */
export function designState(d: Design, base: StudioState): StudioState {
  const st = d.build(base.color)
  return {
    ...base,
    model: 'ip16pro',
    mat: st.mat, color: st.color, inten: st.inten ?? 80, pat: st.pat || 'none', patColor: st.patColor || '#F4F1EA', patScale: st.patScale || 8, patGap: defaultPatGap(st.pat || 'none', st.patScale || 8),
    pw: st.pw ? { ...pwDefaults(), ...st.pw } : base.pw,
    stitch: !!st.stitch, buttons: st.buttons, sel: null,
  }
}
