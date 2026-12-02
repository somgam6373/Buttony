import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Option } from '../core/types'
import { openColorPicker } from './colorPickerState'

export function Chips({ options, value, onPick, disabled }: { options: readonly Option[]; value: string; onPick(v: string): void; disabled?: boolean }) {
  return (
    <div className="chips">
      {options.map(([v, label]) => (
        <button key={v} type="button" className="chip" aria-pressed={value === v} disabled={disabled} onClick={() => onPick(v)}>
          {label}
        </button>
      ))}
    </div>
  )
}

const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v)

/** 앱 안의 색 고르기 창을 여는 버튼. 저장된 값이 손상됐으면 fallback 색으로 연다. */
export function ColorButton({ label, value, fallback = '#888888', onInput, disabled }: { label: string; value: string; fallback?: string; onInput(hex: string): void; disabled?: boolean }) {
  const v = isHex(value) ? value : fallback
  return (
    <button
      type="button"
      className="cpbtn"
      aria-label={label}
      disabled={disabled}
      style={{ '--c': v } as CSSProperties}
      onClick={(e) => openColorPicker({ label, value: v, onInput, returnFocus: e.currentTarget })}
    />
  )
}

/** 색 견본 줄. picker를 주면 맨 앞에 직접 고르기 버튼을 둔다. */
export function Swatches({ colors, value, onPick, picker }: { colors: readonly string[]; value: string; onPick(c: string): void; picker?: ReactNode }) {
  const cur = value.toLowerCase()
  return (
    <div className="sw">
      {picker}
      {colors.map((c) => (
        <button key={c} type="button" className="swatch" style={{ background: c }} aria-label={'색 ' + c} aria-pressed={cur === c.toLowerCase()} onClick={() => onPick(c)} />
      ))}
    </div>
  )
}

/** drawKey가 바뀔 때만 다시 그리는 캔버스 썸네일 */
export function Thumb({ w, h = w, drawKey, draw }: { w: number; h?: number; drawKey: string; draw(g: CanvasRenderingContext2D): void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const g = ref.current!.getContext('2d')!
    g.clearRect(0, 0, w, h)
    g.save()
    draw(g)
    g.restore()
    // draw는 매 렌더마다 새 함수라서 drawKey로만 다시 그린다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawKey, w, h])
  return <canvas ref={ref} width={w} height={h} />
}

/** 입력 중인 문자열("1." 등)을 지우지 않는 숫자 입력. 유효한 숫자일 때만 onChange를 부른다. */
export function NumberField({ value, onChange, ...rest }: { value: number; onChange(v: number): void; id: string; min?: number; max?: number; step: number }) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <input
      type="number"
      {...rest}
      value={draft ?? String(value)}
      onChange={(e) => {
        setDraft(e.target.value)
        const v = parseFloat(e.target.value)
        if (isFinite(v)) onChange(v)
      }}
      onBlur={() => setDraft(null)}
    />
  )
}

export const Icon = ({ d, size = 20, width = 2 }: { d: string; size?: number; width?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
