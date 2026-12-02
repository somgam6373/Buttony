import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { hex2hsv, hsv2hex } from '../core/color'
import { closeColorPicker, usePickerTarget, type PickerTarget } from './colorPickerState'

const RECENT_KEY = 'bcs-recent-colors'

function recentColors(): string[] {
  try {
    const r = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]')
    return Array.isArray(r) ? r.filter((c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) : []
  } catch {
    return []
  }
}

function rememberColor(c: string) {
  const r = [c, ...recentColors().filter((x) => x.toLowerCase() !== c.toLowerCase())].slice(0, 12)
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(r))
  } catch {
    // 최근 색을 못 남겨도 고른 색은 적용됐다
  }
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

/** 누르면 포인터를 잡아 두고, 잡은 동안의 이동만 받는다 */
function grab(e: RPointerEvent<HTMLDivElement>) {
  if (e.type === 'pointerdown') {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    return true
  }
  return e.currentTarget.hasPointerCapture(e.pointerId)
}

function Panel({ t }: { t: PickerTarget }) {
  const [hsv, setHsv] = useState(() => hex2hsv(t.value))
  const [hexDraft, setHexDraft] = useState<string | null>(null)
  const [invalid, setInvalid] = useState(false)
  const sent = useRef(t.value.toLowerCase())
  const doneRef = useRef<HTMLButtonElement>(null)
  const recent = useState(recentColors)[0]
  const [H, Sa, V] = hsv
  const hx = hsv2hex(H, Sa, V)

  const apply = (h: number, s: number, v: number) => {
    setHsv([h, s, v])
    const c = hsv2hex(h, s, v)
    if (c !== sent.current) {
      sent.current = c
      t.onInput(c)
    }
  }
  const pickSV = (e: RPointerEvent<HTMLDivElement>) => {
    if (!grab(e)) return
    const r = e.currentTarget.getBoundingClientRect()
    apply(H, clamp01((e.clientX - r.left) / r.width), clamp01(1 - (e.clientY - r.top) / r.height))
  }
  const pickHue = (e: RPointerEvent<HTMLDivElement>) => {
    if (!grab(e)) return
    const r = e.currentTarget.getBoundingClientRect()
    apply(Math.max(0, Math.min(359.9, ((e.clientX - r.left) / r.width) * 360)), Sa, V)
  }
  const close = () => {
    if (sent.current !== t.value.toLowerCase()) rememberColor(sent.current)
    closeColorPicker()
  }
  const takeHex = () => {
    if (hexDraft == null) return
    const v = hexDraft.trim().startsWith('#') ? hexDraft.trim() : '#' + hexDraft.trim()
    if (/^#[0-9a-f]{6}$/i.test(v)) {
      apply(...hex2hsv(v))
      setHexDraft(null)
      setInvalid(false)
    } else setInvalid(true)
  }

  useEffect(() => {
    doneRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
    // 열릴 때 한 번만 등록한다. close는 ref로 최신 값을 읽는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <div className="cpback" onClick={close} />
      <div className="cpanel" role="dialog" aria-labelledby="cptitle">
        <div className="cphead">
          <span className="cpprev" style={{ background: hx }} />
          <strong id="cptitle">{t.label.replace(' 직접 고르기', '')}</strong>
          <button type="button" className="btn primary" ref={doneRef} onClick={close}>완료</button>
        </div>
        <div
          className="cpsv"
          role="slider"
          aria-label="채도와 밝기"
          aria-valuetext={hx.toUpperCase()}
          tabIndex={0}
          style={{ background: `linear-gradient(to top,#000,rgba(0,0,0,0)),linear-gradient(to right,#fff,${hsv2hex(H, 1, 1)})` }}
          onPointerDown={pickSV}
          onPointerMove={pickSV}
          onKeyDown={(e) => {
            const st = e.shiftKey ? 0.1 : 0.02
            const d = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, st], ArrowDown: [0, -st] }[e.key]
            if (!d) return
            e.preventDefault()
            apply(H, clamp01(Sa + d[0]), clamp01(V + d[1]))
          }}
        >
          <div className="cpsvthumb" style={{ left: Sa * 100 + '%', top: (1 - V) * 100 + '%', background: hx }} />
        </div>
        <div
          className="cphue"
          role="slider"
          aria-label="색상"
          tabIndex={0}
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={Math.round(H)}
          onPointerDown={pickHue}
          onPointerMove={pickHue}
          onKeyDown={(e) => {
            const st = e.shiftKey ? 20 : 4
            if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') apply((H - st + 360) % 360, Sa, V)
            else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') apply((H + st) % 360, Sa, V)
            else return
            e.preventDefault()
          }}
        >
          <div className="cphuethumb" style={{ left: (H / 360) * 100 + '%', background: hsv2hex(H, 1, 1) }} />
        </div>
        <div className="cprow">
          <label className="sr-only" htmlFor="cphex">색 코드</label>
          <input
            id="cphex"
            maxLength={7}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={invalid || undefined}
            value={hexDraft ?? hx.toUpperCase()}
            onChange={(e) => setHexDraft(e.target.value)}
            onBlur={takeHex}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                e.currentTarget.blur()
              }
            }}
          />
          <div className="cprecent" aria-label="최근 쓴 색">
            {recent.map((c) => (
              <button key={c} type="button" style={{ background: c }} aria-label={'최근 색 ' + c} onClick={() => apply(...hex2hsv(c))} />
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

/** 닫힐 때마다 Panel이 사라지므로 열 때마다 새 상태로 시작한다 */
export default function ColorPicker() {
  const t = usePickerTarget()
  return t && <Panel t={t} />
}
