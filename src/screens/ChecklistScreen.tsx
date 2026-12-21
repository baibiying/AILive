import { useMemo } from 'react'
import { useStore } from '@/store'

export function ChecklistScreen() {
  const { state, setChecklist, setScreen, canGoLive, startLive, updatePersona } =
    useStore()
  const errs = useMemo(() => canGoLive(), [canGoLive, state])
  const ready = state.pool.filter((p) => p.prepStatus === 'ready').length

  const lamps = [
    {
      on: state.persona.registerStatus === 'confirmed',
      label: '虚拟人注册',
    },
    { on: state.checklist.aiLabelOk, label: 'AI 标识' },
    {
      on: ready >= 1 && state.checklist.catalogOk,
      label: '歌池 / 曲库',
    },
    {
      on: state.checklist.streamOk && state.checklist.onDutyConfirm,
      label: '推流 / 值守',
    },
  ]

  return (
    <div className="panel">
      <h1>开播检查</h1>
      <p className="muted">
        四项相关检查通过后才能开始直播。试播账号：
        <strong> {state.persona.douyinAccountNote}</strong>
      </p>

      <div className="row" style={{ margin: '1rem 0', gap: '1.25rem' }}>
        {lamps.map((l) => (
          <span key={l.label} className={`lamp${l.on ? ' on' : ''}`}>
            <i />
            {l.label}
          </span>
        ))}
      </div>

      <div className="grid-2">
        <div>
          <label className="check">
            <input
              type="checkbox"
              checked={state.persona.registerStatus === 'confirmed'}
              onChange={(e) =>
                updatePersona({
                  registerStatus: e.target.checked
                    ? 'confirmed'
                    : 'pending',
                })
              }
            />
            人设卡勾选：形象声线与已注册虚拟人一致（注册状态 → 已勾选一致）
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={state.checklist.aiLabelOk}
              onChange={(e) =>
                setChecklist({ aiLabelOk: e.target.checked })
              }
            />
            预览画面上肉眼可见「人工智能生成」标识
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={state.checklist.catalogOk}
              onChange={(e) =>
                setChecklist({ catalogOk: e.target.checked })
              }
            />
            曲库连接正常；今晚至少 {ready} 首已就绪
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={state.checklist.streamOk}
              onChange={(e) => setChecklist({ streamOk: e.target.checked })}
            />
            推流就绪（本版为模拟勾选，尚未接直播伴侣）
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={state.checklist.onDutyConfirm}
              onChange={(e) =>
                setChecklist({ onDutyConfirm: e.target.checked })
              }
            />
            我本人在席值守控制台
          </label>
        </div>
        <div className="preview-face" style={{ width: '100%', aspectRatio: '16/10' }}>
          画面预览（占位）
          <br />
          AI 标识 · 开
          <br />
          {state.persona.name}
        </div>
      </div>

      {errs.length > 0 && (
        <div className="err-box" style={{ marginTop: '0.85rem' }}>
          还不能开播：{errs.join('；')}
        </div>
      )}

      <div className="actions">
        <button type="button" className="btn" onClick={() => setScreen('prep')}>
          返回预生成
        </button>
        <button
          type="button"
          className="btn primary"
          disabled={errs.length > 0}
          onClick={startLive}
        >
          开始直播
        </button>
      </div>
    </div>
  )
}
