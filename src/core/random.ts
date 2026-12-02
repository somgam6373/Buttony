/** 시드 고정 난수. 같은 시드면 같은 배치가 나와야 해서 Math.random 대신 쓴다. */
export function mulberry(a: number): () => number {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const uid = () => Math.random().toString(36).slice(2, 8)
