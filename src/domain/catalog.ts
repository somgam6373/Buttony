import type { Btn, Option } from '../core/types'
import { uid } from '../core/random'

export const MATS: Record<string, { name: string; stitch?: boolean }> = {
  silicone: { name: '매트 실리콘' },
  gloss: { name: '글로시 하드' },
  jelly: { name: '투명 젤리' },
  leather: { name: '가죽', stitch: true },
  linen: { name: '린넨' },
  carbon: { name: '카본' },
  wood: { name: '원목' },
}

export const CASE_PATTERNS: Record<string, string> = {
  patch: '패치워크', none: '단색', stripe: '세로줄', diag: '사선줄', check: '체크', dot: '도트', grid: '격자',
  zig: '지그재그', wave: '물결', star: '별', marble: '대리석', grad: '그라데이션',
}

export const BUTTON_PATTERNS: Record<string, string> = {
  none: '없음', stripe: '줄무늬', diag: '사선', check: '체크', dot: '도트', grid: '격자', zig: '지그재그',
  wave: '물결', ring: '동심원', burst: '방사', speckle: '얼룩', ombre: '그라데이션',
}

/** 패턴 크기에 맞춘 기본 무늬 간격(mm). 간격 슬라이더가 생기기 전 모습과 같다. */
export function defaultPatGap(pat: string, scale: number) {
  const k: Record<string, number> = { dot: 0.48, star: 0.52, zig: 0.3, wave: 0.3 }
  return Math.round(scale * (k[pat] ?? 1) * 2) / 2
}

export const SHAPES: Option[] = [['round', '원형'], ['oval', '타원'], ['square', '둥근 사각'], ['flower', '꽃'], ['heart', '하트'], ['star', '별'], ['hex', '육각']]
export const HOLES: Option[] = [['4', '4구'], ['2', '2구'], ['shank', '다리단추'], ['0', '구멍 없음']]
export const BMATS: Option[] = [['gloss', '광택 플라스틱'], ['matte', '매트'], ['metal', '금속'], ['pearl', '자개'], ['wood', '나무'], ['fabric', '천 싸개']]
export const TSTYLES: Option[] = [['x', 'X자'], ['par', '두 줄'], ['box', '네모']]
export const BACKGROUNDS: Option[] = [['light', '밝은 바닥'], ['dark', '어두운 바닥'], ['check', '투명 체크']]

export const CASE_COLORS = ['#F4F1EA', '#1F2430', '#2E4057', '#A9BFA3', '#E9A6B8', '#8DB7D8', '#D9C7A3', '#5C6B73', '#7B5EA7', '#B3202A', '#E8C14A', '#C8643C']
/**
 * 휴대폰 본체 색: 블랙, 그래파이트, 화이트, 실버, 내추럴, 데저트, 블루, 핑크, 그린, 퍼플,
 * 미드나이트, 스페이스 그레이, 스타라이트, 골드, 로즈 골드, 레드, 옐로, 스카이 블루, 민트, 라벤더
 */
export const DEVICE_COLORS = [
  '#1C1D21', '#3A3D44', '#F2F1EC', '#D9DADC', '#BDB6AA', '#C7A889', '#5D7389', '#E8C7C8', '#8FA79A', '#A99BC0',
  '#232A35', '#5E6066', '#ECE4D6', '#E3CFA8', '#E6B9A6', '#B3202A', '#F3D86B', '#A9C9E3', '#BFE3D0', '#CDBFE6',
]
export const BTN_COLORS = ['#F4F1EA', '#1F2430', '#2E4057', '#D4AF37', '#C0C4CC', '#B87333', '#B08457', '#D7263D', '#F2B632', '#5E8B6A', '#E9A6B8', '#8DB7D8', '#7B5EA7']

export type ButtonPreset = Omit<Btn, 'id' | 'x' | 'y' | 'rot'> & { n: string }

export const PRESETS: ButtonPreset[] = [
  { n: '클래식 4구', shape: 'round', size: 12, holes: '4', mat: 'gloss', color: '#F4F1EA', rim: true, thread: true, tc: '#2E4057', ts: 'x' },
  { n: '금속 다리단추', shape: 'round', size: 14, holes: 'shank', mat: 'metal', color: '#D4AF37', rim: true, thread: false, tc: '#F4F1EA', ts: 'x' },
  { n: '자개 2구', shape: 'round', size: 10, holes: '2', mat: 'pearl', color: '#EDE7E0', rim: true, thread: true, tc: '#8DB7D8', ts: 'x' },
  { n: '원목 4구', shape: 'round', size: 18, holes: '4', mat: 'wood', color: '#B08457', rim: true, thread: true, tc: '#F4F1EA', ts: 'par' },
  { n: '빨강 하트', shape: 'heart', size: 16, holes: '2', mat: 'gloss', color: '#D7263D', rim: false, thread: true, tc: '#F4F1EA', ts: 'x' },
  { n: '노랑 꽃', shape: 'flower', size: 20, holes: '4', mat: 'matte', color: '#F2B632', rim: true, thread: true, tc: '#1F2430', ts: 'x' },
  { n: '은색 별', shape: 'star', size: 16, holes: 'shank', mat: 'metal', color: '#C0C4CC', rim: false, thread: false, tc: '#F4F1EA', ts: 'x' },
  { n: '네이비 싸개', shape: 'round', size: 22, holes: '0', mat: 'fabric', color: '#2E4057', rim: false, thread: false, tc: '#F4F1EA', ts: 'x' },
  { n: '줄무늬 4구', shape: 'round', size: 14, holes: '4', mat: 'gloss', color: '#2E4057', pat: 'stripe', pc: '#F4F1EA', ps: 6, rim: true, thread: true, tc: '#F4F1EA', ts: 'x' },
  { n: '체크 사각', shape: 'square', size: 14, holes: '4', mat: 'matte', color: '#8DB7D8', pat: 'check', pc: '#F4F1EA', ps: 6, rim: false, thread: true, tc: '#2E4057', ts: 'x' },
  { n: '핑크 도트', shape: 'round', size: 16, holes: '2', mat: 'gloss', color: '#E9A6B8', pat: 'dot', pc: '#F4F1EA', ps: 7, rim: true, thread: true, tc: '#D7263D', ts: 'x' },
  { n: '진주 타원', shape: 'oval', size: 16, holes: '0', mat: 'pearl', color: '#F6F0EA', rim: true, thread: false, tc: '#F4F1EA', ts: 'x' },
  { n: '미니 셔츠', shape: 'round', size: 9, holes: '4', mat: 'gloss', color: '#FFFFFF', rim: true, thread: true, tc: '#8DB7D8', ts: 'par' },
  { n: '코트 네이비', shape: 'round', size: 22, holes: '4', mat: 'matte', color: '#1F2430', rim: true, thread: true, tc: '#C0C4CC', ts: 'x' },
  { n: '나무 타원 2구', shape: 'oval', size: 18, holes: '2', mat: 'wood', color: '#8A5A35', rim: true, thread: true, tc: '#F4F1EA', ts: 'x' },
  { n: '구리 다리단추', shape: 'round', size: 15, holes: 'shank', mat: 'metal', color: '#B87333', rim: true, thread: false, tc: '#F4F1EA', ts: 'x' },
  { n: '골드 육각', shape: 'hex', size: 14, holes: 'shank', mat: 'metal', color: '#D4AF37', rim: false, thread: false, tc: '#F4F1EA', ts: 'x' },
  { n: '민트 육각', shape: 'hex', size: 13, holes: '2', mat: 'gloss', color: '#9ED8C6', rim: true, thread: true, tc: '#2E4057', ts: 'x' },
  { n: '레몬 꽃', shape: 'flower', size: 15, holes: '2', mat: 'gloss', color: '#F7E26B', rim: true, thread: true, tc: '#D7263D', ts: 'x' },
  { n: '하늘 하트', shape: 'heart', size: 14, holes: '2', mat: 'matte', color: '#8DB7D8', rim: false, thread: true, tc: '#FFFFFF', ts: 'x' },
  { n: '블랙 별', shape: 'star', size: 15, holes: '0', mat: 'gloss', color: '#1F2430', rim: false, thread: false, tc: '#F4F1EA', ts: 'x' },
  { n: '자개 사각', shape: 'square', size: 13, holes: '4', mat: 'pearl', color: '#EDE7E0', rim: true, thread: true, tc: '#B08457', ts: 'box' },
  { n: '체크 싸개', shape: 'round', size: 20, holes: '0', mat: 'fabric', color: '#C8643C', pat: 'check', pc: '#F4F1EA', ps: 5, rim: false, thread: false, tc: '#F4F1EA', ts: 'x' },
  { n: '빨강 도트', shape: 'round', size: 16, holes: '4', mat: 'gloss', color: '#D7263D', pat: 'dot', pc: '#FFFFFF', ps: 6, rim: true, thread: true, tc: '#FFFFFF', ts: 'x' },
  { n: '나이테 나무', shape: 'round', size: 20, holes: '4', mat: 'wood', color: '#B08457', pat: 'ring', pc: '#6B4426', ps: 7, rim: true, thread: true, tc: '#F4F1EA', ts: 'par' },
  { n: '캔디 방사', shape: 'round', size: 16, holes: '2', mat: 'gloss', color: '#E9A6B8', pat: 'burst', pc: '#FFFFFF', ps: 5, rim: true, thread: true, tc: '#D7263D', ts: 'x' },
  { n: '보라 그라데이션', shape: 'round', size: 15, holes: '4', mat: 'gloss', color: '#7B5EA7', pat: 'ombre', pc: '#E9A6B8', ps: 6, rim: true, thread: true, tc: '#FFFFFF', ts: 'x' },
  { n: '데님 줄무늬', shape: 'square', size: 14, holes: '4', mat: 'matte', color: '#3D5F8A', pat: 'stripe', pc: '#C9D6E5', ps: 7, rim: false, thread: true, tc: '#F2B632', ts: 'x' },
  { n: '사선 스트라이프', shape: 'round', size: 15, holes: '4', mat: 'gloss', color: '#1B998B', pat: 'diag', pc: '#F4F1EA', ps: 6, rim: true, thread: true, tc: '#F4F1EA', ts: 'x' },
  { n: '격자 사각', shape: 'square', size: 15, holes: '4', mat: 'matte', color: '#F4F1EA', pat: 'grid', pc: '#B3202A', ps: 6, rim: false, thread: true, tc: '#B3202A', ts: 'box' },
  { n: '지그재그 꽃', shape: 'flower', size: 18, holes: '2', mat: 'gloss', color: '#F46036', pat: 'zig', pc: '#F8E7B0', ps: 5, rim: true, thread: true, tc: '#2E294E', ts: 'x' },
  { n: '물결 하늘', shape: 'round', size: 16, holes: '4', mat: 'gloss', color: '#8DB7D8', pat: 'wave', pc: '#FFFFFF', ps: 5, rim: true, thread: true, tc: '#2E4057', ts: 'par' },
  { n: '테라조 얼룩', shape: 'round', size: 18, holes: '2', mat: 'matte', color: '#EDE7E0', pat: 'speckle', pc: '#C8643C', ps: 8, rim: false, thread: true, tc: '#5C6B73', ts: 'x' },
  { n: '선셋 그라데이션', shape: 'heart', size: 16, holes: '2', mat: 'gloss', color: '#F2B632', pat: 'ombre', pc: '#D7263D', ps: 6, rim: false, thread: true, tc: '#FFFFFF', ts: 'x' },
  { n: '은색 4구', shape: 'round', size: 13, holes: '4', mat: 'metal', color: '#C0C4CC', rim: true, thread: true, tc: '#1F2430', ts: 'x' },
  { n: '골드 꽃', shape: 'flower', size: 16, holes: 'shank', mat: 'metal', color: '#D4AF37', rim: false, thread: false, tc: '#F4F1EA', ts: 'x' },
  { n: '자개 하트', shape: 'heart', size: 13, holes: '0', mat: 'pearl', color: '#F6F0EA', rim: false, thread: false, tc: '#F4F1EA', ts: 'x' },
  { n: '올리브 싸개', shape: 'round', size: 18, holes: '0', mat: 'fabric', color: '#6B705C', pat: 'dot', pc: '#E8DCC2', ps: 6, rim: false, thread: false, tc: '#F4F1EA', ts: 'x' },
  { n: '라벤더 타원', shape: 'oval', size: 15, holes: '2', mat: 'matte', color: '#A99BC0', rim: true, thread: true, tc: '#FFFFFF', ts: 'x' },
  { n: '초코 육각', shape: 'hex', size: 15, holes: '4', mat: 'wood', color: '#6B4426', rim: true, thread: true, tc: '#E8DCC2', ts: 'box' },
]

export function makeButton(p: ButtonPreset, x: number, y: number): Btn {
  return {
    id: uid(), x, y, pat: p.pat || 'none', pc: p.pc || '#F4F1EA', ps: p.ps || 6,
    shape: p.shape, size: p.size, holes: p.holes, mat: p.mat, color: p.color, rim: p.rim, thread: p.thread, tc: p.tc, ts: p.ts, rot: 0,
  }
}
