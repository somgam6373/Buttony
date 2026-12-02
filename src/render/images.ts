import { requestRedraw } from './redraw'

/** 사진 조각의 이미지 캐시. 원본 data URL은 상태(S.imgs)에 있고, 앱이 조회 함수를 연결한다. */
let sourceOf: (id: string) => string | undefined = () => undefined
const cache: Record<string, HTMLImageElement> = {}

/** 이미지가 새로 로드될 때마다 늘어난다. 케이스 이미지 캐시 키에 넣어 다시 그리게 한다. */
export let imageEpoch = 0

export function setImageSource(fn: (id: string) => string | undefined) {
  sourceOf = fn
}

function load(id: string, url: string) {
  const im = new Image()
  cache[id] = im
  return new Promise<void>((resolve) => {
    im.onload = () => {
      imageEpoch++
      requestRedraw()
      resolve()
    }
    im.src = url
  })
}

/** 로드가 끝난 이미지만 돌려준다. 처음 요청이면 로드를 시작하고 null. */
export function imgFor(id: string | null | undefined): HTMLImageElement | null {
  if (!id) return null
  const url = sourceOf(id)
  if (!url) return null
  if (!cache[id]) void load(id, url)
  const im = cache[id]
  return im.complete && im.naturalWidth ? im : null
}

export function preloadImage(id: string, url: string) {
  return load(id, url)
}

export function forgetImage(id: string) {
  delete cache[id]
}
