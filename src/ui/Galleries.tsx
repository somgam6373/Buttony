import { memo } from 'react'
import { PRESETS } from '../domain/catalog'
import { DESIGNS } from '../domain/designs'
import { addPreset, applyDesign } from '../store/actions'
import { S } from '../store/studio'
import { Thumb } from './controls'
import { drawDesign, drawPreset } from './thumbs'

/** 시안 목록. 그림은 처음 한 번만 그리므로 상태를 구독하지 않는다. */
export const DesignsPane = memo(function DesignsPane() {
  return (
    <div className="dsgs">
      {DESIGNS.map((d) => (
        <button key={d.n} type="button" className="dsg" onClick={() => applyDesign(d)}>
          <Thumb w={300} h={360} drawKey="" draw={(g) => drawDesign(g, d, S)} />
          <strong>{d.n}</strong>
          <span>{d.d}</span>
        </button>
      ))}
    </div>
  )
})

export const ExamplesPane = memo(function ExamplesPane() {
  return (
    <div className="gallery">
      {PRESETS.map((p) => (
        <button key={p.n} type="button" className="ex" onClick={() => addPreset(p)}>
          <Thumb w={128} drawKey="" draw={(g) => drawPreset(g, p)} />
          <span>{p.n}</span>
        </button>
      ))}
    </div>
  )
})
