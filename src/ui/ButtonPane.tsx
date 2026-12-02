import type { Btn } from '../core/types'
import { BMATS, BTN_COLORS, BUTTON_PATTERNS, HOLES, PRESETS, SHAPES, TSTYLES } from '../domain/catalog'
import {
  addPreset, copySelected, deleteSelected, duplicateSelected, matchSelectedButton, moveSelectedInStack, paste, setButton,
} from '../store/actions'
import { selectedButton, showTab, ui, useStudio } from '../store/studio'
import { Chips, ColorButton, NumberField, Swatches, Thumb } from './controls'
import Segments from './Segments'
import { drawButtonPattern } from './thumbs'

function ButtonEditor({ b }: { b: Btn }) {
  const S = useStudio()
  const hasPat = (b.pat || 'none') !== 'none', hasHoles = b.holes === '4' || b.holes === '2'
  const look = JSON.stringify({ ...b, id: '', x: 0, y: 0 })
  return (
    <div id="b-edit" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <Segments
        pane="btn"
        pin={
          <>
            <button className="btn" type="button" onClick={duplicateSelected}>복제</button>
            <button className="btn" type="button" onClick={() => copySelected(false)}>복사</button>
            <button className="btn" type="button" disabled={!ui.clip} onClick={paste}>붙여넣기</button>
            <button className="btn" type="button" onClick={() => moveSelectedInStack(true)}>앞으로</button>
            <button className="btn" type="button" onClick={() => moveSelectedInStack(false)}>뒤로</button>
            {S.pat === 'patch' && <button className="btn" type="button" onClick={matchSelectedButton}>패치워크 색 맞추기</button>}
            <button className="btn danger" type="button" onClick={deleteSelected}>삭제</button>
          </>
        }
        segs={[
          {
            k: 'shape', label: '모양·크기',
            body: (
              <>
                <fieldset><legend>모양</legend><Chips options={SHAPES} value={b.shape} onPick={(v) => setButton('shape', v, true)} /></fieldset>
                <label className="f" htmlFor="r-size">지름 <span className="v">{b.size} mm</span>
                  <input type="range" id="r-size" min="4" max="40" step="0.5" value={b.size} onChange={(e) => setButton('size', +e.target.value)} />
                </label>
                <fieldset><legend>구멍</legend><Chips options={HOLES} value={b.holes} onPick={(v) => setButton('holes', v, true)} /></fieldset>
                <label className="check" htmlFor="k-rim"><input type="checkbox" id="k-rim" checked={!!b.rim} onChange={(e) => setButton('rim', e.target.checked, true)} />안쪽 테두리 홈</label>
              </>
            ),
          },
          {
            k: 'mat', label: '소재·색',
            body: (
              <>
                <fieldset><legend>소재</legend><Chips options={BMATS} value={b.mat} onPick={(v) => setButton('mat', v, true)} /></fieldset>
                <fieldset>
                  <legend>색</legend>
                  <Swatches colors={BTN_COLORS} value={b.color} onPick={(c) => setButton('color', c, true)}
                    picker={<ColorButton label="단추 색 직접 고르기" value={b.color} onInput={(c) => setButton('color', c)} />} />
                </fieldset>
              </>
            ),
          },
          {
            k: 'pat', label: '패턴',
            body: (
              <>
                <fieldset>
                  <legend>패턴</legend>
                  <div className="mats">
                    {Object.entries(BUTTON_PATTERNS).map(([k, label]) => (
                      <button key={k} type="button" className="mat" aria-pressed={(b.pat || 'none') === k} onClick={() => setButton('pat', k, true)}>
                        <Thumb w={96} drawKey={look} draw={(g) => drawButtonPattern(g, b, k)} />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend>패턴 색</legend>
                  <Swatches colors={BTN_COLORS} value={b.pc || '#F4F1EA'} onPick={(c) => setButton('pc', c, true)}
                    picker={<ColorButton label="패턴 색 직접 고르기" value={b.pc || '#F4F1EA'} disabled={!hasPat} onInput={(c) => setButton('pc', c)} />} />
                </fieldset>
                <label className="f" htmlFor="r-ps">무늬 개수 (지름 기준) <span className="v">{b.ps || 6}개</span>
                  <input type="range" id="r-ps" min="2" max="16" step="1" disabled={!hasPat} value={b.ps || 6} onChange={(e) => setButton('ps', +e.target.value)} />
                </label>
              </>
            ),
          },
          {
            k: 'thread', label: '실',
            body: (
              <fieldset>
                <legend>실</legend>
                <div className="row">
                  <label className="check" htmlFor="k-thread"><input type="checkbox" id="k-thread" disabled={!hasHoles} checked={!!b.thread} onChange={(e) => setButton('thread', e.target.checked, true)} />실 달기</label>
                  <ColorButton label="실 색" value={b.tc} disabled={!hasHoles || !b.thread} onInput={(c) => setButton('tc', c)} />
                </div>
                <Chips options={TSTYLES} value={b.ts} disabled={!(b.holes === '4' && b.thread)} onPick={(v) => setButton('ts', v, true)} />
              </fieldset>
            ),
          },
          {
            k: 'pos', label: '회전·위치',
            body: (
              <>
                <label className="f" htmlFor="r-rot">회전 <span className="v">{b.rot}°</span>
                  <input type="range" id="r-rot" min="0" max="359" step="1" value={b.rot} onChange={(e) => setButton('rot', +e.target.value)} />
                </label>
                <div className="split two">
                  <label className="f" htmlFor="n-x">가로 위치 mm (중앙 0)<NumberField id="n-x" step={0.5} value={b.x} onChange={(v) => setButton('x', v)} /></label>
                  <label className="f" htmlFor="n-y">세로 위치 mm (중앙 0)<NumberField id="n-y" step={0.5} value={b.y} onChange={(v) => setButton('y', v)} /></label>
                </div>
              </>
            ),
          },
        ]}
      />
    </div>
  )
}

export default function ButtonPane() {
  useStudio()
  const b = selectedButton()
  if (b) return <ButtonEditor b={b} />
  return (
    <div className="empty" id="b-empty">
      <span>캔버스에서 단추를 눌러 편집하거나, 새 단추를 추가하세요.</span>
      <div className="row">
        <button className="btn primary" type="button" onClick={() => addPreset(PRESETS[0])}>＋ 새 단추</button>
        <button className="btn" type="button" onClick={() => showTab('ex')}>단추 샘플에서 고르기</button>
      </div>
    </div>
  )
}
