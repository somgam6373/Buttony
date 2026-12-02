import { BACKGROUNDS, CASE_COLORS, CASE_PATTERNS, DEVICE_COLORS, MATS } from '../domain/catalog'
import { findModel, MODEL_GROUPS } from '../domain/models'
import { PW_PAL_NAMES, PW_PALS, PW_PRESETS } from '../domain/patchwork'
import { currentPatchwork } from '../domain/patchworkGeometry'
import { imageEpoch } from '../render/images'
import {
  choosePattern, choosePatchShape, setBackground, setCustomSize, setDoc, setPatternScale, setPw,
} from '../store/actions'
import { setCutMode, useStudio } from '../store/studio'
import { Chips, ColorButton, NumberField, Swatches, Thumb } from './controls'
import Segments from './Segments'
import { caseMatOpts, casePatOpts, drawCaseSwatch, pwShapeOpts } from './thumbs'

function PatchworkOptions() {
  const S = useStudio()
  const isCut = S.pw.shape === 'custom', g = isCut ? currentPatchwork(S) : null
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <fieldset>
        <legend>조각 모양</legend>
        <div className="mats">
          {PW_PRESETS.map(([k, label]) => {
            const o = pwShapeOpts(S, k)
            return (
              <button key={k} type="button" className="mat" aria-pressed={S.pw.shape === k} onClick={() => choosePatchShape(k)}>
                <Thumb w={96} drawKey={JSON.stringify(o) + imageEpoch} draw={(g) => drawCaseSwatch(g, o)} />
                <span>{label}</span>
              </button>
            )
          })}
        </div>
      </fieldset>
      <button type="button" className={'cutcard' + (isCut ? ' on' : '')} onClick={() => setCutMode(true)}>
        <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="6" r="3" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="6" cy="18" r="3" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M8.5 7.5L20 18M8.5 16.5L20 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        <span className="cutcard-tx">
          <strong>{isCut ? '직접 자른 조각' : '직접 자르기'}</strong>
          <small>{isCut ? `선 ${(S.pw.cuts || []).length}개 · 조각 ${g ? g.polys.length : 0}개 · 눌러서 이어서 자르기` : '미리보기에 선을 그어 조각을 원하는 모양으로 나눠요'}</small>
        </span>
        <svg className="cutcard-go" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <fieldset>
        <legend>색 조합</legend>
        <div className="chips">
          {PW_PAL_NAMES.map(([k, label]) => (
            <button key={k} type="button" className="chip palchip" aria-pressed={S.pw.pal === k} onClick={() => setPw('pal', k)}>
              <span>{label}</span>
              <i aria-hidden="true">{PW_PALS[k].slice(0, 5).map((c, j) => <b key={j} style={{ background: c }} />)}</i>
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>설정</legend>
        <div className="split two">
          <label className="check" htmlFor="pw-st"><input type="checkbox" id="pw-st" checked={!!S.pw.stitch} onChange={(e) => setPw('stitch', e.target.checked)} />이음선 스티치</label>
          <label className="check" htmlFor="pw-snap"><input type="checkbox" id="pw-snap" checked={S.pw.snap !== false} onChange={(e) => setPw('snap', e.target.checked)} />단추를 이음선에 자동 맞춤</label>
        </div>
      </fieldset>
      <p className="hint" id="pw-tip">미리보기에서 조각을 누르면 그 조각만 바꿀 수 있어요.</p>
    </div>
  )
}

/** 간격 조절이 의미 있는 케이스 패턴. 대리석·그라데이션·패치워크는 반복 무늬가 아니다. */
const GAP_PATTERNS = new Set(['stripe', 'diag', 'check', 'dot', 'grid', 'zig', 'wave', 'star'])

export default function CasePane() {
  const S = useStudio()
  const noPat = S.pat === 'none', isPw = S.pat === 'patch'
  const caseColor = (
    <fieldset>
      <legend>케이스 색</legend>
      <Swatches colors={CASE_COLORS} value={S.color} onPick={(c) => setDoc('color', c, true)}
        picker={<ColorButton label="케이스 색 직접 고르기" value={S.color} fallback="#2e4057" onInput={(c) => setDoc('color', c)} />} />
    </fieldset>
  )
  return (
    <Segments
      pane="case"
      segs={[
        {
          k: 'pw', label: '패치워크',
          body: isPw ? <PatchworkOptions /> : (
            <div className="segempty">
              <p>케이스를 패치워크로 바꾸면 조각 모양, 색 조합, 조각별 편집을 쓸 수 있어요.</p>
              <button type="button" className="btn primary" onClick={() => choosePattern('patch')}>패치워크로 바꾸기</button>
            </div>
          ),
        },
        {
          k: 'pat', label: '패턴',
          body: (
            <>
              <fieldset>
                <legend>케이스 패턴</legend>
                <div className="mats">
                  {Object.entries(CASE_PATTERNS).map(([k, label]) => {
                    const o = casePatOpts(S, k)
                    return (
                      <button key={k} type="button" className="mat" aria-pressed={S.pat === k} onClick={() => choosePattern(k)}>
                        <Thumb w={96} drawKey={JSON.stringify(o) + imageEpoch} draw={(g) => drawCaseSwatch(g, o)} />
                        <span>{label}</span>
                      </button>
                    )
                  })}
                </div>
              </fieldset>
              {caseColor}
              {!isPw && (
                <fieldset>
                  <legend>패턴 색</legend>
                  <Swatches colors={[...CASE_COLORS, '#FFFFFF']} value={S.patColor} onPick={(c) => setDoc('patColor', c, true)}
                    picker={<ColorButton label="패턴 색 직접 고르기" value={S.patColor} fallback="#f4f1ea" disabled={noPat} onInput={(c) => setDoc('patColor', c)} />} />
                </fieldset>
              )}
              <label className="f" htmlFor="pscale">패턴 크기 <span className="v">{S.patScale} mm</span>
                <input type="range" id="pscale" min="2" max="30" step="0.5" disabled={noPat} value={S.patScale} onChange={(e) => setPatternScale(+e.target.value)} />
              </label>
              <label className="f" htmlFor="pgap">패턴 간격 <span className="v">{S.patGap} mm</span>
                <input type="range" id="pgap" min="0" max="30" step="0.5" disabled={!GAP_PATTERNS.has(S.pat)} value={S.patGap} onChange={(e) => setDoc('patGap', +e.target.value)} />
              </label>
            </>
          ),
        },
        {
          k: 'mat', label: '소재',
          body: (
            <>
              <fieldset>
                <legend>케이스 소재</legend>
                <div className="mats">
                  {Object.entries(MATS).map(([k, m]) => {
                    const o = caseMatOpts(S, k)
                    return (
                      <button key={k} type="button" className="mat" aria-pressed={S.mat === k} onClick={() => setDoc('mat', k, true)}>
                        <Thumb w={96} drawKey={JSON.stringify(o)} draw={(g) => drawCaseSwatch(g, o)} />
                        <span>{m.name}</span>
                      </button>
                    )
                  })}
                </div>
              </fieldset>
              <label className="f" htmlFor="inten">질감 세기 <span className="v">{S.inten}%</span>
                <input type="range" id="inten" min="0" max="100" step="1" value={S.inten} onChange={(e) => setDoc('inten', +e.target.value)} />
              </label>
              <label className="check" htmlFor="k-stitch"><input type="checkbox" id="k-stitch" checked={!!S.stitch} onChange={(e) => setDoc('stitch', e.target.checked, true)} />스티치 테두리</label>
            </>
          ),
        },
        {
          k: 'col', label: '색',
          body: (
            <>
              <fieldset>
                <legend>기종 색</legend>
                <Swatches colors={DEVICE_COLORS} value={S.devColor} onPick={(c) => setDoc('devColor', c, true)}
                  picker={<ColorButton label="기종 색 직접 고르기" value={S.devColor} fallback="#3a3d44" onInput={(c) => setDoc('devColor', c)} />} />
              </fieldset>
              <fieldset><legend>미리보기 배경</legend><Chips options={BACKGROUNDS} value={S.bg} onPick={setBackground} /></fieldset>
            </>
          ),
        },
        {
          k: 'model', label: '기종',
          body: (
            <>
              <label className="f" htmlFor="model">제품·기종
                <select id="model" value={S.model} onChange={(e) => setDoc('model', e.target.value, true)}>
                  {MODEL_GROUPS.map(([label, ids]) => (
                    <optgroup key={label} label={label}>
                      {ids.map((id) => <option key={id} value={id}>{findModel(id).name}</option>)}
                    </optgroup>
                  ))}
                  <option value="custom">직접 입력</option>
                </select>
              </label>
              {S.model === 'custom' && (
                <div className="split">
                  <label className="f" htmlFor="cw">가로 mm<NumberField id="cw" min={40} max={120} step={0.1} value={S.custom.w} onChange={(v) => setCustomSize('w', v)} /></label>
                  <label className="f" htmlFor="ch">세로 mm<NumberField id="ch" min={80} max={220} step={0.1} value={S.custom.h} onChange={(v) => setCustomSize('h', v)} /></label>
                  <label className="f" htmlFor="cr">모서리 mm<NumberField id="cr" min={0} max={30} step={0.5} value={S.custom.r} onChange={(v) => setCustomSize('r', v)} /></label>
                </div>
              )}
            </>
          ),
        },
      ]}
    />
  )
}
