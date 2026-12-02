import { useSyncExternalStore } from 'react'

export interface PickerTarget {
  label: string
  value: string
  /** 고르는 동안 계속 불린다 */
  onInput(hex: string): void
  /** 닫은 뒤 초점을 돌려줄 버튼 */
  returnFocus: HTMLElement
}

let target: PickerTarget | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((fn) => fn())

export function openColorPicker(t: PickerTarget) {
  target = t
  emit()
}

export function closeColorPicker() {
  const t = target
  target = null
  emit()
  t?.returnFocus.focus()
}

export function usePickerTarget() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
    () => target,
  )
}
