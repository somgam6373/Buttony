import { useEffect, useRef } from 'react'
import { bindPointer } from '../canvas/pointer'
import { attachViewport, resetZoom, Z, zoomStep } from '../canvas/viewport'
import { PRESETS } from '../domain/catalog'
import { currentPatchwork } from '../domain/patchworkGeometry'
import { addPreset, clearButtons, copySelected, deleteSelected, matchAllButtons, paste, savePng, shufflePatches } from '../store/actions'
import { caseCardOpen, currentModel, selectedButton, toast, ui, undo, undoStack, useStudio } from '../store/studio'
import { Icon } from './controls'
import { useStoredFlag } from './useStoredFlag'
import PatchEditCard, { CaseEditCard } from './PatchEditCard'

/** 접기/펴기 버튼처럼 한쪽이 사라지면 다른 쪽으로 초점을 옮긴다 */
function useFocusAfter(dep: unknown) {
  const next = useRef<HTMLElement | null>(null)
  useEffect(() => {
    next.current?.focus()
    next.current = null
  }, [dep])
  return next
}

function Tools() {
  const isPw = useStudio().pat === 'patch'
  // 처음에는 펼친 상태. 저장값이 없으면 켜짐인 플래그라 '펼침'을 저장한다.
  const [open, setOpen] = useStoredFlag('bcs-tools-open')
  const folded = !open, setFolded = (v: boolean) => setOpen(!v)
  const colRef = useRef<HTMLButtonElement>(null), moreRef = useRef<HTMLButtonElement>(null)
  const focusNextRef = useFocusAfter(folded)
  return (
    <div className={'tools' + (folded ? ' folded' : '')} role="toolbar" aria-label="작업">
      <button className="btn" type="button" aria-label="되돌리기" title="되돌리기" disabled={!undoStack.length} onClick={undo}>
        <Icon d="M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
      </button>
      <button className="btn" type="button" aria-label="단추 추가" title="단추 추가" onClick={() => addPreset(PRESETS[0])}>
        <Icon d="M12 5v14M5 12h14" />
      </button>
      <button className="btn danger" type="button" aria-label="단추 모두 지우기" title="단추 모두 지우기" onClick={clearButtons}>
        <Icon d="M9 20h11M4.6 14.4l8.8-8.8a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L11.6 17.4a2 2 0 0 1-1.4.6H7.8a2 2 0 0 1-1.4-.6l-1.8-1.8a1 1 0 0 1 0-1.2zM9 10l5 5" />
      </button>
      <button className="btn" type="button" aria-label="조각 다시 섞기" title={isPw ? '조각 다시 섞기' : '패치워크 패턴일 때 쓸 수 있어요'} disabled={!isPw} onClick={shufflePatches}>
        <Icon d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
      </button>
      <button className="btn" type="button" aria-label="단추 색을 케이스에 맞추기" title="단추 색을 케이스에 맞추기" onClick={matchAllButtons}>
        <Icon d="M12 3a9 9 0 1 0 0 18c.8 0 1.5-.7 1.5-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.8.7-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-4.3-4-7.8-9-7.8zM7.5 12h.01M9.5 7.5h.01M14.5 7.5h.01" />
      </button>
      <button className="btn primary" type="button" aria-label="PNG로 저장" title="PNG로 저장" onClick={savePng}>
        <Icon d="M12 4v11M7 10l5 5 5-5M5 20h14" />
      </button>
      <button className="btn tfold" ref={colRef} type="button" aria-label="작업 버튼 숨기기" aria-expanded={!folded} title="숨기기" onClick={() => { focusNextRef.current = moreRef.current; setFolded(true) }}>
        <Icon d="M6 15l6-6 6 6" size={18} width={2.4} />
      </button>
      <button className="btn tmore" ref={moreRef} type="button" aria-label="작업 버튼 보이기" title="작업 버튼" hidden={!folded} onClick={() => { focusNextRef.current = colRef.current; setFolded(false) }}>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.8" fill="currentColor" /><circle cx="12" cy="12" r="1.8" fill="currentColor" /><circle cx="19" cy="12" r="1.8" fill="currentColor" /></svg>
      </button>
    </div>
  )
}

function ZoomBar({ hidden, setHidden }: { hidden: boolean; setHidden(v: boolean): void }) {
  const hideRef = useRef<HTMLButtonElement>(null), showRef = useRef<HTMLButtonElement>(null)
  const focusNextRef = useFocusAfter(hidden)
  return (
    <>
      <div className="zoombar" role="group" aria-label="미리보기 확대·축소" hidden={hidden}>
        <button type="button" id="zout" aria-label="축소" onClick={() => zoomStep(1 / 1.4)}>−</button>
        <span id="zlabel">{Math.round(Z.s * 100)}%</span>
        <button type="button" id="zin" aria-label="확대" onClick={() => zoomStep(1.4)}>+</button>
        <button type="button" id="zfit" onClick={resetZoom}>맞춤</button>
        <button type="button" id="zhide" ref={hideRef} aria-label="확대·축소 바와 상세 정보 숨기기" title="숨기기" onClick={() => { focusNextRef.current = showRef.current; setHidden(true) }}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
      </div>
      <button type="button" className="zshow" ref={showRef} aria-label="확대·축소 바와 상세 정보 보이기" title="확대·축소" hidden={!hidden} onClick={() => { focusNextRef.current = hideRef.current; setHidden(false) }}>
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M13 13l4.5 4.5M6 8.5h5M8.5 6v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      </button>
    </>
  )
}

export default function Stage() {
  const S = useStudio()
  const stageRef = useRef<HTMLElement>(null), cvRef = useRef<HTMLCanvasElement>(null)
  const [zoomHidden, setZoomHidden] = useStoredFlag('bcs-zoombar-hidden')

  useEffect(() => {
    const detach = attachViewport(cvRef.current!, stageRef.current!)
    const unbind = bindPointer(cvRef.current!)
    return () => {
      unbind()
      detach()
    }
  }, [])

  const m = currentModel(), sel = !!selectedButton(), g = ui.cutMode ? currentPatchwork(S) : null
  const caseOpen = caseCardOpen()
  const peOpen = ui.cutMode || S.selPatch != null || caseOpen

  return (
    <section className={'stage' + (peOpen ? ' pe-open' : '')} id="stage" data-bg={S.bg} ref={stageRef}>
      <Tools />
      <canvas id="cv" ref={cvRef} tabIndex={0} aria-label="케이스 미리보기. 단추를 끌어서 옮겨요" />
      <div className={'dim' + (sel ? ' under-fab' : '')} id="dim" hidden={zoomHidden}>
        {m.name} · {m.w} × {m.h} mm · 단추 {S.buttons.length}개
      </div>
      <ZoomBar hidden={zoomHidden} setHidden={setZoomHidden} />
      {sel && (
        <>
          <button type="button" className="fab fab-del" aria-label="선택한 단추 삭제" title="선택한 단추 삭제" onClick={() => { deleteSelected(); toast('단추를 삭제했어요. 되돌리기로 복구할 수 있어요') }}>
            <Icon d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" size={24} />
          </button>
          <button type="button" className="fab fab-copy" aria-label="선택한 단추 복사해서 붙여넣기" title="선택한 단추 복사" onClick={() => { if (copySelected(false)) { paste(); toast('단추를 복사했어요') } }}>
            <Icon d="M9 9h11v11H9zM5 15H4V4h11v1" size={24} />
          </button>
        </>
      )}
      {ui.cutMode && (
        <div className="cutbadge" role="status">
          <span>{ui.cutPan ? '끌어서 화면 이동, 탭해서 천 바꾸기' : '끌어서 자르고, 탭해서 천 바꾸기'}</span>
          <b>선 {(S.pw.cuts || []).length} · 조각 {g ? g.polys.length : 0}</b>
        </div>
      )}
      {caseOpen ? <CaseEditCard /> : peOpen && <PatchEditCard />}
    </section>
  )
}
