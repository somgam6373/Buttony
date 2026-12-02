import { useEffect } from 'react'
import { copySelected, deleteSelected, deselect, duplicateSelected, nudgeSelected, paste } from '../store/actions'
import { selectedButton, undo } from '../store/studio'

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

/** 문서 전체 단축키. 입력 칸에서 친 키는 건드리지 않는다. */
export function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
      if (e.ctrlKey || e.metaKey) {
        const key = e.key.toLowerCase()
        const handled =
          key === 'z' ? (undo(), true)
          : key === 'd' ? (duplicateSelected(), true)
          : key === 'c' ? copySelected(false)
          : key === 'x' ? copySelected(true)
          : key === 'v' ? paste()
          : false
        if (handled) e.preventDefault()
        return
      }
      if (e.key === 'Escape') {
        deselect()
        return
      }
      if (!selectedButton()) return
      const a = ARROWS[e.key], st = e.shiftKey ? 2 : 0.5
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        deleteSelected()
      } else if (a) {
        e.preventDefault()
        nudgeSelected(a[0] * st, a[1] * st)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
}
