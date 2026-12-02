import { useEffect, useRef, type ReactNode } from 'react'
import { segGo, ui, type SegPane } from '../store/studio'

export interface Segment {
  k: string
  label: string
  body: ReactNode
}

/** 설정 시트 안의 세부 메뉴. 고른 메뉴는 기억한다. pin은 메뉴 위에 늘 보이는 버튼 줄. */
export default function Segments({ pane, segs, pin }: { pane: SegPane; segs: Segment[]; pin?: ReactNode }) {
  const cur = segs.find((s) => s.k === ui.seg[pane]) ?? segs[0]
  const btnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const b = btnRef.current!
    const sheet = b.closest('.sheet')
    if (sheet) sheet.scrollTop = 0
    b.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [cur.k])

  const panelId = `seg-${pane}-${cur.k}`
  return (
    <>
      {pin && <div className="row pinrow">{pin}</div>}
      <div className="seg" role="tablist" aria-label="세부 메뉴">
        {segs.map((s) => (
          <button
            key={s.k}
            ref={s === cur ? btnRef : undefined}
            type="button"
            className="segbtn"
            role="tab"
            aria-selected={s === cur}
            aria-controls={s === cur ? panelId : undefined}
            onClick={() => segGo(pane, s.k)}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div className="segsec" id={panelId} role="tabpanel">
        {cur.body}
      </div>
    </>
  )
}
