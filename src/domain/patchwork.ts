import type { Option, Patchwork } from '../core/types'

export const PW_PALS: Record<string, string[]> = {
  vintage: ['#C8643C', '#E8DCC2', '#2E4057', '#8FA98B', '#E0A526', '#F4F1EA', '#A35D6A'],
  pastel: ['#F6C6D0', '#BFE0E8', '#F8E7B0', '#CFE3C4', '#D9CCEB', '#FFFFFF', '#F4D9C6'],
  denim: ['#2F4A6D', '#3D5F8A', '#5B7FA8', '#8FA9C8', '#1F3350', '#C9D6E5', '#E8E1D3'],
  mono: ['#1F2430', '#5C6B73', '#9AA5AD', '#D3D8DC', '#F4F1EA', '#3A3D44', '#BFC5CA'],
  vivid: ['#D7263D', '#F2B632', '#1B998B', '#2E86AB', '#F46036', '#F4F1EA', '#2E294E'],
}
export const PW_PAL_NAMES: Option[] = [['vintage', '빈티지'], ['pastel', '파스텔'], ['denim', '데님'], ['mono', '모노톤'], ['vivid', '비비드']]
export const PW_PRESETS: Option[] = [['square', '정사각'], ['brick', '벽돌'], ['tri', '삼각'], ['hex', '육각'], ['crazy', '자유형']]
export const PW_BASES: Option[] = [['blank', '빈 판'], ...PW_PRESETS]

export const FAB_TYPES: Option[] = [
  ['solid', '민무늬'], ['gingham', '깅엄'], ['dot', '도트'], ['stripe', '줄무늬'], ['floral', '잔꽃'], ['denim', '데님'], ['corduroy', '코듀로이'],
  ['knit', '니트'], ['lace', '레이스'], ['stitch', '자수'], ['plaid', '타탄'], ['houndstooth', '하운드투스'], ['photo', '내 사진'],
]
/** 자동 배치에 쓰는 천 종류. '내 사진'은 제외한다. */
export const FAB_RANDOM = FAB_TYPES.slice(0, 12).map((t) => t[0])

export function pwDefaults(): Patchwork {
  return { shape: 'square', pal: 'vintage', seed: 1, stitch: true, snap: true, ov: {}, base: 'square', cuts: [] }
}

export const palette = (name: string) => PW_PALS[name] || PW_PALS.vintage
