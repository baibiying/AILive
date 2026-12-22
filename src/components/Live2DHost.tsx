import { useEffect, useRef, useState } from 'react'
import * as PIXI from 'pixi.js'
import { Live2DModel } from 'pixi-live2d-display/cubism4'

declare global {
  interface Window {
    PIXI?: typeof PIXI
  }
}

window.PIXI = PIXI
Live2DModel.registerTicker(PIXI.Ticker)

const MODEL_URL = '/live2d/hiyori/Hiyori.model3.json'
const CANVAS_W = 520
const CANVAS_H = 780
/** 从头顶裁到大腿中段，脚和小腿留在画布外 */
const HEAD_TO_THIGH = 0.68

type MouthCore = {
  setParameterValueById?: (id: unknown, v: number) => void
  getParameterValueById?: (id: unknown) => number
  getParameterCount?: () => number
  _parameterIds?: unknown[]
}

function parameterLabel(id: unknown): string {
  if (typeof id === 'string') return id
  if (id && typeof id === 'object') {
    const rec = id as { getString?: () => string; s?: string; id?: string }
    return rec.getString?.() ?? rec.s ?? rec.id ?? String(id)
  }
  return String(id ?? '')
}

function resolveParam(core: MouthCore, name: string): unknown {
  const ids = core._parameterIds ?? []
  for (const id of ids) {
    if (parameterLabel(id) === name) return id
  }
  const count = core.getParameterCount?.() ?? 0
  for (let i = 0; i < count; i++) {
    const id = ids[i]
    if (parameterLabel(id) === name) return id
  }
  return name
}

export function Live2DHost({
  mouthOpen,
  singing,
  portrait = false,
}: {
  mouthOpen: number
  singing: boolean
  portrait?: boolean
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const modelRef = useRef<Live2DModel | null>(null)
  const mouthRef = useRef(0)
  const [failed, setFailed] = useState(false)

  mouthRef.current = Math.max(0, Math.min(1, mouthOpen))

  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    let disposed = false
    const app = new PIXI.Application({
      width: CANVAS_W,
      height: CANVAS_H,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
    })
    wrap.innerHTML = ''
    wrap.appendChild(app.view as HTMLCanvasElement)

    void Live2DModel.from(MODEL_URL, { autoInteract: false })
      .then((model) => {
        if (disposed) {
          model.destroy()
          return
        }
        modelRef.current = model
        model.anchor.set(0.5, 0)
        model.scale.set(1)
        const fullH = Math.max(model.height, 1)
        const padTop = portrait ? 8 : 26
        const padBottom = portrait ? 0 : 10
        const crop = portrait ? 0.56 : HEAD_TO_THIGH
        const scaleByHeight =
          (CANVAS_H - padTop - padBottom) / (fullH * crop)
        model.scale.set(scaleByHeight)
        model.x = CANVAS_W / 2
        model.y = padTop
        const core = model.internalModel?.coreModel as MouthCore | undefined
        const mouthId = core ? resolveParam(core, 'ParamMouthOpenY') : 'ParamMouthOpenY'
        const formId = core ? resolveParam(core, 'ParamMouthForm') : 'ParamMouthForm'
        const applyMouth = () => {
          const open = mouthRef.current
          core?.setParameterValueById?.(mouthId, open)
          core?.setParameterValueById?.(formId, open > 0.08 ? 0.15 : 0.35)
        }
        model.internalModel.on('beforeModelUpdate', applyMouth)
        app.stage.addChild(model)
        void model.motion('Idle')
      })
      .catch(() => {
        if (!disposed) setFailed(true)
      })

    return () => {
      disposed = true
      modelRef.current = null
      app.destroy(true, { children: true, texture: true, baseTexture: true })
    }
  }, [portrait])

  useEffect(() => {
    const model = modelRef.current
    if (!model || !singing) return
    const t = window.setInterval(() => {
      void model.motion('Idle')
    }, 12000)
    return () => window.clearInterval(t)
  }, [singing])

  if (failed) {
    return <div className="muted">Live2D 模型加载失败，请刷新舞台页。</div>
  }

  return <div className="live2d-host" ref={wrapRef} />
}
