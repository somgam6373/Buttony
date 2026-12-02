export function hex2rgb(h: string): [number, number, number] {
  h = h.replace('#', '')
  if (h.length === 3) h = h.split('').map((x) => x + x).join('')
  const n = parseInt(h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function rgb2hex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
}

export function mix(h: string, t: string, a: number): string {
  const A = hex2rgb(h), B = hex2rgb(t)
  return rgb2hex(A[0] + (B[0] - A[0]) * a, A[1] + (B[1] - A[1]) * a, A[2] + (B[2] - A[2]) * a)
}

export const lighten = (h: string, a: number) => mix(h, '#ffffff', a)
export const darken = (h: string, a: number) => mix(h, '#000000', a)

export function rgbaOf(h: string, a: number): string {
  const c = hex2rgb(h)
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`
}

export function hsv2hex(h: number, s: number, v: number): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1))
  }
  return rgb2hex(f(5) * 255, f(3) * 255, f(1) * 255)
}

export function hex2hsv(hx: string): [number, number, number] {
  const c = hex2rgb(hx), r = c[0] / 255, g = c[1] / 255, b = c[2] / 255
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
  let h = 0
  if (d) {
    if (mx === r) h = ((g - b) / d) % 6
    else if (mx === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return [h, mx ? d / mx : 0, mx]
}
