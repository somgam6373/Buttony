/**
 * 렌더 계층이 "다시 그려 달라"고 위로 알리는 통로.
 * 렌더 코드는 상태나 캔버스를 모르므로, 앱이 시작할 때 처리 함수를 연결한다.
 */
let handler: () => void = () => {}

export function setRedrawHandler(fn: () => void) {
  handler = fn
}

export function requestRedraw() {
  handler()
}

/** 줌·팬 중에는 캐시된 이미지를 늘려 쓰고, 멈추고 240ms 뒤 고해상도로 다시 그린다. */
export let interacting = false
let timer = 0

export function interactPing() {
  interacting = true
  clearTimeout(timer)
  timer = window.setTimeout(() => {
    interacting = false
    requestRedraw()
  }, 240)
}
