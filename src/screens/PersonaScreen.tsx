import { useMemo, useState } from 'react'
import { Live2DHost } from '@/components/Live2DHost'
import { APPEARANCE_OPTIONS, VOICE_OPTIONS } from '@/data/catalog'
import { speakText } from '@/lib/speak'
import { useStore } from '@/store'

export function PersonaScreen() {
  const { state, updatePersona, exportPersona, setScreen, canGoPool } = useStore()
  const p = state.persona
  const [showErr, setShowErr] = useState(false)
  const errs = useMemo(() => canGoPool(), [canGoPool, state.persona])

  const setList = (
    key: 'catchphrases' | 'bannedTopics' | 'encourageLines' | 'thankLines',
    index: number,
    value: string,
  ) => {
    updatePersona((prev) => {
      const next = [...prev[key]]
      next[index] = value
      return { ...prev, [key]: next }
    })
  }

  const addList = (
    key: 'catchphrases' | 'bannedTopics' | 'encourageLines' | 'thankLines',
  ) => {
    updatePersona((prev) => ({ ...prev, [key]: [...prev[key], ''] }))
  }

  const removeList = (
    key: 'catchphrases' | 'bannedTopics' | 'encourageLines' | 'thankLines',
    index: number,
  ) => {
    updatePersona((prev) => ({
      ...prev,
      [key]: prev[key].filter((_, i) => i !== index),
    }))
  }

  return (
    <div className="panel">
      <h1>人设卡</h1>
      <p className="muted">
        原创虚拟人信息。不上传真人照片，不复刻真人声线。保存写入本机。
      </p>

      <div className="grid-2" style={{ marginTop: '1rem' }}>
        <div>
          <div className="field">
            <label>人设名</label>
            <input
              value={p.name}
              onChange={(e) => updatePersona({ name: e.target.value })}
              maxLength={20}
            />
          </div>
          <div className="field">
            <label>对外一句话（≤40 字）</label>
            <input
              value={p.tagline}
              onChange={(e) => updatePersona({ tagline: e.target.value })}
              maxLength={40}
            />
          </div>
          <div className="field">
            <label>年龄感</label>
            <input
              value={p.ageFeel}
              onChange={(e) => updatePersona({ ageFeel: e.target.value })}
            />
          </div>
          {p.traits.map((t, i) => (
            <div className="field" key={i}>
              <label>性格第 {i + 1} 句</label>
              <input
                value={t}
                maxLength={30}
                onChange={(e) => {
                  const traits = [...p.traits] as [string, string, string]
                  traits[i] = e.target.value
                  updatePersona({ traits })
                }}
              />
            </div>
          ))}
          <div className="field">
            <label>抖音账号备注（试播实际开播号）</label>
            <input
              value={p.douyinAccountNote}
              onChange={(e) =>
                updatePersona({ douyinAccountNote: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>虚拟人注册状态</label>
            <select
              value={p.registerStatus}
              onChange={(e) =>
                updatePersona({
                  registerStatus: e.target.value as typeof p.registerStatus,
                })
              }
            >
              <option value="unregistered">未注册</option>
              <option value="pending">已注册待核验</option>
              <option value="confirmed">已勾选一致</option>
            </select>
          </div>
          <div className="field">
            <label>注册核对日</label>
            <input
              type="date"
              value={p.registerCheckedAt}
              onChange={(e) =>
                updatePersona({ registerCheckedAt: e.target.value })
              }
            />
          </div>
        </div>

        <div>
          <div className="row" style={{ marginBottom: '1rem' }}>
            <div className="preview-host">
              <Live2DHost mouthOpen={0} singing={false} />
              <div className="muted">Live2D 样例 Hiyori（临时，非正式人设）</div>
            </div>
            <div>
              <div className="field">
                <label>形象编号</label>
                <select
                  value={p.appearanceId}
                  onChange={(e) =>
                    updatePersona({ appearanceId: e.target.value })
                  }
                >
                  {APPEARANCE_OPTIONS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>声线编号</label>
                <select
                  value={p.voiceId}
                  onChange={(e) => updatePersona({ voiceId: e.target.value })}
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="btn ghost"
                onClick={() =>
                  speakText(
                    `你好，我是${p.name || '歌生'}。今晚只唱官方曲库里的歌。`,
                    p.voiceId,
                  )
                }
              >
                试听 10 秒
              </button>
            </div>
          </div>

          <ListEditor
            title="口头禅"
            items={p.catchphrases}
            onChange={(i, v) => setList('catchphrases', i, v)}
            onAdd={() => addList('catchphrases')}
            onRemove={(i) => removeList('catchphrases', i)}
          />
          <ListEditor
            title="禁说话题"
            items={p.bannedTopics}
            onChange={(i, v) => setList('bannedTopics', i, v)}
            onAdd={() => addList('bannedTopics')}
            onRemove={(i) => removeList('bannedTopics', i)}
          />
          <ListEditor
            title="默认鼓励话术"
            items={p.encourageLines}
            onChange={(i, v) => setList('encourageLines', i, v)}
            onAdd={() => addList('encourageLines')}
            onRemove={(i) => removeList('encourageLines', i)}
          />
          <ListEditor
            title="默认答谢话术（可用 {昵称} {歌名}）"
            items={p.thankLines}
            onChange={(i, v) => setList('thankLines', i, v)}
            onAdd={() => addList('thankLines')}
            onRemove={(i) => removeList('thankLines', i)}
          />
          <div className="field">
            <label>曲库没有时的回复</label>
            <input
              value={p.noCatalogReply}
              onChange={(e) =>
                updatePersona({ noCatalogReply: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>歌池没有时的回复</label>
            <input
              value={p.notInPoolReply}
              onChange={(e) =>
                updatePersona({ notInPoolReply: e.target.value })
              }
            />
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginTop: '1rem', boxShadow: 'none' }}>
        <h2>开播前勾选</h2>
        <label className="check">
          <input
            type="checkbox"
            checked={p.checks.appearanceMatches}
            onChange={(e) =>
              updatePersona({
                checks: { ...p.checks, appearanceMatches: e.target.checked },
              })
            }
          />
          形象、声线与抖音已注册虚拟人一致
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={p.checks.bannedLoaded}
            onChange={(e) =>
              updatePersona({
                checks: { ...p.checks, bannedLoaded: e.target.checked },
              })
            }
          />
          禁说话题已读过，回复模板已按本卡生成
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={p.checks.operatorOnDuty}
            onChange={(e) =>
              updatePersona({
                checks: { ...p.checks, operatorOnDuty: e.target.checked },
              })
            }
          />
          本场由我本人值守控制台，不自动发出任何对观众的话
        </label>
      </div>

      {showErr && errs.length > 0 && (
        <div className="err-box" style={{ marginTop: '0.85rem' }}>
          还不能进入歌池：{errs.join('；')}
        </div>
      )}

      <div className="actions">
        <button type="button" className="btn" onClick={exportPersona}>
          导出人设卡
        </button>
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            const e = canGoPool()
            if (e.length) {
              setShowErr(true)
              return
            }
            setScreen('pool')
          }}
        >
          下一步：今晚歌池
        </button>
      </div>
    </div>
  )
}

function ListEditor({
  title,
  items,
  onChange,
  onAdd,
  onRemove,
}: {
  title: string
  items: string[]
  onChange: (i: number, v: string) => void
  onAdd: () => void
  onRemove: (i: number) => void
}) {
  return (
    <div style={{ marginBottom: '0.85rem' }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <strong style={{ fontSize: '0.9rem' }}>{title}</strong>
        <button type="button" className="btn ghost" onClick={onAdd}>
          添加
        </button>
      </div>
      {items.map((item, i) => (
        <div className="row" key={i} style={{ marginTop: '0.35rem' }}>
          <input
            style={{ flex: 1 }}
            value={item}
            onChange={(e) => onChange(i, e.target.value)}
          />
          <button type="button" className="btn ghost" onClick={() => onRemove(i)}>
            删
          </button>
        </div>
      ))}
    </div>
  )
}
