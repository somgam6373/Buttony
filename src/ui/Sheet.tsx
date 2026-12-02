import { useEffect, useRef, useState } from 'react'
import { setSheet, SHEET_LEVELS, ui, useStudio, type SheetLevel, type Tab } from '../store/studio'
import ButtonPane from './ButtonPane'
import CasePane from './CasePane'
import { DesignsPane, ExamplesPane } from './Galleries'

const landscape = matchMedia('(orientation: landscape)')
const W_KEY = 'bcs-sheet-w'

/** 세로 화면 단계별 시트 높이(화면 높이 비율). App.css의 .sheet 높이와 같은 값. */
const RATIO: Record<SheetLevel, number> = { min: 0, mid: 0.42, max: 0.78 }
const LABEL: Record<SheetLevel, string> = { min: '접힘', mid: '중간', max: '펼침' }

function storedW() {
  try {
    return +(localStorage.getItem(W_KEY) || 0)
  } catch {
    return 0
  }
}

function step(lv: SheetLevel, d: 1 | -1): SheetLevel {
  return SHEET_LEVELS[Math.max(0, Math.min(2, SHEET_LEVELS.indexOf(lv) + d))]
}

/**
 * 미리보기와 설정 시트 사이 손잡이.
 * 세로 화면: 끌다 놓으면 접힘/중간/펼침 중 가까운 단계로 맞춘다. 빠르게 튕기면 그 방향 다음 단계, 탭하면 다음 단계로 돈다.
 * 가로 화면: 좌우로 끌어 시트 너비를 조절한다.
 */
function Splitter({ sheetRef }: { sheetRef: { current: HTMLDivElement | null } }) {
  const [land, setLand] = useState(landscape.matches)
  const [dragging, setDragging] = useState(false)
  const start = useRef({ x: 0, y: 0, w: 0, h: 0, moved: false, py: 0, pt: 0, vy: 0 })
  const ref = useRef<HTMLDivElement>(null)

  const maxW = () => Math.max(240, window.innerWidth - ref.current!.offsetWidth - 220)
  const setW = (w: number) => {
    w = Math.max(240, Math.min(maxW(), w))
    sheetRef.current!.style.width = w + 'px'
    if (ui.sheet === 'min') setSheet('mid')
    try {
      localStorage.setItem(W_KEY, String(Math.round(w)))
    } catch {
      // 저장 못 해도 이번 세션에는 적용된다
    }
  }
  const release = (lv: SheetLevel) => {
    const st = sheetRef.current!.style
    st.height = st.display = st.transition = ''
    setSheet(lv)
  }

  useEffect(() => {
    const w = storedW()
    if (w > 0) sheetRef.current!.style.width = Math.min(w, maxW()) + 'px'
    const onChange = () => setLand(landscape.matches)
    landscape.addEventListener('change', onChange)
    return () => landscape.removeEventListener('change', onChange)
    // 처음 한 번 저장된 너비를 적용한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div
      ref={ref}
      className={'splitter' + (dragging ? ' on' : '')}
      role={land ? 'separator' : 'button'}
      aria-orientation={land ? 'vertical' : undefined}
      aria-label={land ? '미리보기와 설정 영역 크기 조절. 좌우 화살표로 조절' : '설정 시트 ' + LABEL[ui.sheet] + '. 눌러서 크기 바꾸기, 위아래 화살표로 조절'}
      tabIndex={0}
      onPointerDown={(e) => {
        e.preventDefault()
        const r = sheetRef.current!.getBoundingClientRect(), c = ui.sheet === 'min'
        start.current = { x: e.clientX, y: e.clientY, h: c ? 0 : r.height, w: c ? 0 : r.width, moved: false, py: e.clientY, pt: e.timeStamp, vy: 0 }
        e.currentTarget.setPointerCapture(e.pointerId)
        setDragging(true)
      }}
      onPointerMove={(e) => {
        if (!dragging) return
        const s = start.current
        if (land) return setW(s.w + (s.x - e.clientX))
        if (!s.moved && Math.abs(e.clientY - s.y) < 6) return
        s.moved = true
        const dt = e.timeStamp - s.pt
        if (dt > 0) s.vy = (s.py - e.clientY) / dt
        s.py = e.clientY
        s.pt = e.timeStamp
        const st = sheetRef.current!.style
        st.transition = 'none'
        st.display = 'block'
        st.height = Math.max(0, Math.min(window.innerHeight * RATIO.max, s.h + (s.y - e.clientY))) + 'px'
      }}
      onPointerUp={() => {
        setDragging(false)
        if (land) return
        const s = start.current
        if (!s.moved) return setSheet(SHEET_LEVELS[(SHEET_LEVELS.indexOf(ui.sheet) + 1) % 3])
        if (Math.abs(s.vy) > 0.5) return release(step(ui.sheet, s.vy > 0 ? 1 : -1))
        const h = sheetRef.current!.getBoundingClientRect().height / window.innerHeight
        release(SHEET_LEVELS.reduce((a, b) => (Math.abs(RATIO[b] - h) < Math.abs(RATIO[a] - h) ? b : a)))
      }}
      onPointerCancel={() => {
        setDragging(false)
        if (!land) release(ui.sheet)
      }}
      onKeyDown={(e) => {
        if (land) {
          const d = { ArrowLeft: 30, ArrowRight: -30 }[e.key]
          if (!d) return
          e.preventDefault()
          setW(sheetRef.current!.getBoundingClientRect().width + d)
          return
        }
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          setSheet(SHEET_LEVELS[(SHEET_LEVELS.indexOf(ui.sheet) + 1) % 3])
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault()
          setSheet(step(ui.sheet, e.key === 'ArrowUp' ? 1 : -1))
        }
      }}
      onDoubleClick={() => {
        if (land) setW(sheetRef.current!.getBoundingClientRect().width > maxW() * 0.5 ? maxW() * 0.35 : maxW() * 0.6)
      }}
    >
      <span />
    </div>
  )
}

const pane = (tab: Tab) => ({ className: 'pane', id: 'p-' + tab, role: 'tabpanel', 'aria-labelledby': 't-' + tab, hidden: ui.tab !== tab })

/** 시트를 아래로 스크롤하면 하단 탭을 숨기고, 위로 스크롤하면 다시 보인다 */
function onSheetScroll(e: { currentTarget: HTMLDivElement }, last: { current: number }) {
  const y = e.currentTarget.scrollTop, d = y - last.current
  if (Math.abs(d) < 8) return
  last.current = y
  const hide = d > 0 && y > 40, b = document.body
  if (hide === b.classList.contains('tabs-hide')) return
  if (hide) b.style.setProperty('--tabs-h', document.querySelector<HTMLElement>('.tabs')!.offsetHeight + 'px')
  b.classList.toggle('tabs-hide', hide)
}

export default function Sheet() {
  useStudio()
  const ref = useRef<HTMLDivElement>(null)
  const lastY = useRef(0)
  return (
    <>
      <Splitter sheetRef={ref} />
      <div className={'sheet lv-' + ui.sheet + (ui.peek ? ' peek' : '')} id="sheet" ref={ref} onScroll={(e) => onSheetScroll(e, lastY)}>
        <div {...pane('case')}><CasePane /></div>
        <div {...pane('btn')}><ButtonPane /></div>
        <div {...pane('ex')}><ExamplesPane /></div>
        <div {...pane('dsg')}><DesignsPane /></div>
      </div>
    </>
  )
}
