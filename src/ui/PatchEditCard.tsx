import { useEffect, useState } from 'react'
import { BTN_COLORS, CASE_COLORS, DEVICE_COLORS } from '../domain/catalog'
import { FAB_TYPES, palette, PW_BASES, PW_PAL_NAMES, PW_PALS } from '../domain/patchwork'
import { imageEpoch } from '../render/images'
import { chooseFabric, clearCuts, deselectPatch, resetPatch, selectedPatchSpec, setCutBase, setDoc, setPatch, setPw, undoLastCut } from '../store/actions'
import { notify, setCutMode, toggleCutPan, ui, useStudio } from '../store/studio'
import { openColorPicker } from './colorPickerState'
import { Icon, Thumb } from './controls'
import { drawFabric } from './thumbs'

const TARGET_LABEL = { base: '바탕색', acc: '무늬색' }

/** 자르기 도구 막대. 시작 판과 색 조합은 작은 메뉴로 고른다. */
function CutBar() {
  const S = useStudio()
  const [menu, setMenu] = useState<'base' | 'pal' | null>(null)
  const cuts = (S.pw.cuts || []).length, base = S.pw.base || 'blank'

  useEffect(() => {
    if (!menu) return
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element).closest('[data-menu]')) setMenu(null)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [menu])

  const toggle = (k: 'base' | 'pal') => setMenu(menu === k ? null : k)
  const pick = (fn: () => void) => () => {
    setMenu(null)
    fn()
  }

  return (
    <div className="cutbar" role="toolbar" aria-label="자르기 도구">
      <button type="button" className="cbtn" aria-label="마지막 선 되돌리기" disabled={!cuts} onClick={undoLastCut}>
        <Icon d="M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" size={22} /><span>되돌리기</span>
      </button>
      <button type="button" className="cbtn" aria-label="빈 판으로 처음부터" disabled={!cuts && base === 'blank'} onClick={clearCuts}>
        <Icon d="M4 4h16v16H4z" size={22} /><span>빈 판으로</span>
      </button>
      <button type="button" className="cbtn" aria-label="화면 이동" aria-pressed={ui.cutPan} onClick={toggleCutPan}>
        <Icon d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" size={22} /><span>이동</span>
      </button>
      <button type="button" className="cbtn" data-menu aria-label="시작 판 고르기" aria-haspopup="true" aria-expanded={menu === 'base'} onClick={() => toggle('base')}>
        <Icon d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" size={22} /><span>시작 판</span>
      </button>
      <button type="button" className="cbtn" data-menu aria-label="색 조합 고르기" aria-haspopup="true" aria-expanded={menu === 'pal'} onClick={() => toggle('pal')}>
        <Icon d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.9 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8zM7.5 11.5h.01M10 7.5h.01M14.5 7.5h.01M17 11h.01" size={22} /><span>색 조합</span>
      </button>
      {menu === 'pal' && (
        <div className="cbpop cbpal" data-menu role="menu">
          {PW_PAL_NAMES.map(([k, label]) => (
            <button key={k} type="button" role="menuitemradio" aria-checked={S.pw.pal === k} onClick={pick(() => S.pw.pal !== k && setPw('pal', k))}>
              <span>{label}</span>
              <i aria-hidden="true">{PW_PALS[k].slice(0, 6).map((c, j) => <b key={j} style={{ background: c }} />)}</i>
            </button>
          ))}
        </div>
      )}
      <button type="button" className="cbdone" aria-label="자르기 완료" onClick={() => setCutMode(false)}>
        <Icon d="M5 12.5l4.5 4.5L19 7.5" size={22} /><span>완료</span>
      </button>
      {menu === 'base' && (
        <div className="cbpop" data-menu role="menu">
          {PW_BASES.map(([k, label]) => (
            <button key={k} type="button" role="menuitemradio" aria-checked={base === k} onClick={pick(() => setCutBase(k))}>{label}</button>
          ))}
        </div>
      )}
    </div>
  )
}

/** 미리보기에서 케이스(패치워크 아닐 때)나 카메라를 탭하면 뜨는 색 카드 */
export function CaseEditCard() {
  const S = useStudio()
  const dev = ui.caseCard === 'dev'
  const cols = [...new Set([...(dev ? DEVICE_COLORS : [...CASE_COLORS, '#FFFFFF', ...BTN_COLORS])].map((c) => c.toLowerCase()))]
  const rows = (dev ? [['devColor', '기종 색']] : [['color', '케이스 색'], ...(S.pat !== 'none' ? [['patColor', '무늬 색']] : [])]) as ['color' | 'patColor' | 'devColor', string][]
  const title = dev ? '기종' : '케이스'
  const close = () => {
    ui.caseCard = ''
    notify()
  }
  return (
    <div className="pedit" role="group" aria-label={title + ' 색 바꾸기'}>
      <div className="pe-body">
        <div className="pe-head">
          <strong>{title}</strong>
          <button type="button" className="pe-x" aria-label={title + ' 색 카드 닫기'} onClick={close}>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
        </div>
        {rows.map(([k, label]) => (
          <div key={k} className="pe-colrow" role="group" aria-label={label}>
            <span aria-hidden="true">{label}</span>
            <div className="pe-cols">
              {cols.map((c) => (
                <button key={c} type="button" className="pe-col" style={{ background: c }} aria-label={label + ' ' + c} aria-pressed={c === S[k].toLowerCase()} onClick={() => setDoc(k, c, true)} />
              ))}
              <button
                type="button"
                className="pe-col pe-colmore"
                aria-label={label + ' 직접 고르기'}
                onClick={(e) => openColorPicker({ label, value: S[k], onInput: (c) => setDoc(k, c), returnFocus: e.currentTarget })}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** 미리보기 아래에 뜨는 조각 편집 카드. 자르기 모드에서는 자르기 도구 막대도 함께 보인다. */
export default function PatchEditCard() {
  const S = useStudio()
  const sp = selectedPatchSpec()
  // 지금 색 조합을 앞에 두고, 그 뒤에 케이스·단추 견본 색을 잇는다
  const cols = [...new Set([...palette(S.pw.pal), '#FFFFFF', ...CASE_COLORS, ...BTN_COLORS].map((c) => c.toLowerCase()))]

  return (
    <div className="pedit" role="group" aria-label="조각 바꾸기">
      {ui.cutMode && <CutBar />}
      {!sp ? (
        <div className="pe-hint">조각을 탭하면 천과 색을 바꿀 수 있어요</div>
      ) : (
        <div className="pe-body">
          <div className="pe-head">
            <strong>조각 {S.selPatch! + 1}번</strong>
            <button type="button" className="pe-x" aria-label="이 조각 원래대로" title="이 조각 원래대로" disabled={!S.pw.ov[S.selPatch!]} onClick={resetPatch}>
              <Icon d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4" size={16} width={2.2} />
            </button>
            <button type="button" className="pe-x" aria-label="조각 선택 해제" onClick={deselectPatch}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
          </div>
          <div className="pe-fabs">
            {FAB_TYPES.map(([k, label]) => (
              <button key={k} type="button" className="pe-fab" aria-label={label} aria-pressed={sp.type === k} onClick={() => chooseFabric(k)}>
                <Thumb w={80} drawKey={JSON.stringify(sp) + imageEpoch} draw={(g) => drawFabric(g, 80, k, sp)} />
                <span>{label}</span>
              </button>
            ))}
          </div>
          {(['base', 'acc'] as const).map((t) => (
            <div key={t} className="pe-colrow" role="group" aria-label={TARGET_LABEL[t]}>
              <span aria-hidden="true">{TARGET_LABEL[t]}</span>
              <div className="pe-cols">
                {cols.map((c) => (
                  <button key={c} type="button" className="pe-col" style={{ background: c }} aria-label={TARGET_LABEL[t] + ' ' + c} aria-pressed={c === sp[t].toLowerCase()} onClick={() => setPatch({ [t]: c }, true)} />
                ))}
                <button
                  type="button"
                  className="pe-col pe-colmore"
                  aria-label={TARGET_LABEL[t] + ' 직접 고르기'}
                  onClick={(e) => openColorPicker({ label: TARGET_LABEL[t], value: sp[t], onInput: (c) => setPatch({ [t]: c }), returnFocus: e.currentTarget })}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
