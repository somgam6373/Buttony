import { useLayoutEffect } from 'react'
import './App.css'
import { toggleTab, ui, useStudio, type Tab } from './store/studio'
import ColorPicker from './ui/ColorPicker'
import Sheet from './ui/Sheet'
import Stage from './ui/Stage'
import { useShortcuts } from './ui/useShortcuts'

const TABS: [Tab, string][] = [['case', '케이스'], ['btn', '단추'], ['ex', '단추 샘플'], ['dsg', '디자인 샘플']]

export default function App() {
  useStudio()
  useShortcuts()
  const cutting = ui.cutMode
  // 자르기 모드에서는 미리보기만 보이게 한다. 캔버스 배치 계산 전에 반영되도록 레이아웃 단계에서 바꾼다.
  useLayoutEffect(() => {
    document.body.classList.toggle('cutting', cutting)
  }, [cutting])

  return (
    <>
      <div className="app">
        <h1 className="sr-only">단추 케이스 스튜디오</h1>
        <Stage />
        <Sheet />
        <nav className="tabs" role="tablist" aria-label="설정" onFocus={() => document.body.classList.remove('tabs-hide')}>
          {TABS.map(([k, label]) => (
            <button key={k} className="tab" role="tab" id={'t-' + k} aria-controls={'p-' + k} aria-selected={ui.tab === k} type="button" onClick={() => toggleTab(k)}>
              {label}
            </button>
          ))}
        </nav>
      </div>
      <div className={'toast' + (ui.toastOn ? ' on' : '')} role="status" aria-live="polite">{ui.toast}</div>
      <ColorPicker />
    </>
  )
}
