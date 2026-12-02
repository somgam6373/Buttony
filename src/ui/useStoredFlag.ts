import { useState } from 'react'

/** localStorage에 저장되는 켜짐/꺼짐 값. 저장값이 '0'이 아니면 켜짐. */
export function useStoredFlag(key: string): [boolean, (v: boolean) => void] {
  const [on, setOn] = useState(() => {
    try {
      return localStorage.getItem(key) !== '0'
    } catch {
      return true
    }
  })
  const set = (v: boolean) => {
    setOn(v)
    try {
      localStorage.setItem(key, v ? '1' : '0')
    } catch {
      // 저장 못 해도 이번 세션에는 적용된다
    }
  }
  return [on, set]
}
