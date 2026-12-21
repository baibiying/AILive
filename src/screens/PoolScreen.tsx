import { useMemo, useState } from 'react'
import { catalogById, hasPregenAudio, MOCK_CATALOG } from '@/data/catalog'
import { useStore } from '@/store'

export function PoolScreen() {
  const {
    state,
    addToPool,
    removeFromPool,
    movePool,
    toggleAcceptGift,
    setScreen,
    canGoPrep,
  } = useStore()
  const [q, setQ] = useState('')
  const [showErr, setShowErr] = useState(false)
  const errs = useMemo(() => canGoPrep(), [canGoPrep, state.pool])

  const filtered = MOCK_CATALOG.filter((s) => {
    const key = `${s.title}${s.artist}`.toLowerCase()
    return key.includes(q.trim().toLowerCase())
  })

  return (
    <div>
      <div className="panel">
        <h1>今晚歌池</h1>
        <p className="muted">
          只从模拟官方曲库挑选。上限 20 首。不可播置灰。正式版改为抖音账号实际可用列表。
          测试 AI 分身唱歌时，先加入第一首《茉莉花》试唱样例。这首成片已经备好，加入后会直接显示已就绪。
        </p>
      </div>

      <div className="grid-2" style={{ marginTop: '1rem' }}>
        <div className="panel">
          <h2>曲库</h2>
          <div className="field">
            <label>搜索</label>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="歌名或歌手"
            />
          </div>
          <div className="list">
            {filtered.map((s) => {
              const inPool = state.pool.some((p) => p.catalogId === s.id)
              return (
                <div
                  key={s.id}
                  className={`list-item${s.playable ? '' : ' disabled'}`}
                >
                  <div>
                    <div>
                      {s.title}{' '}
                      <span className="muted">· {s.artist}</span>
                    </div>
                    <span className={`tag ${s.playable ? 'ok' : 'bad'}`}>
                      {s.playable ? '可播' : '不可播'}
                    </span>
                    {hasPregenAudio(s) && (
                      <span className="tag ok" style={{ marginLeft: '0.35rem' }}>
                        试唱成片
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn"
                    disabled={!s.playable || inPool || state.pool.length >= 20}
                    onClick={() => addToPool(s.id)}
                  >
                    {inPool ? '已加入' : '加入'}
                  </button>
                </div>
              )
            })}
          </div>
        </div>

        <div className="panel">
          <h2>
            歌池{' '}
            <span className="muted">
              {state.pool.length}/20
            </span>
          </h2>
          <div className="list">
            {state.pool.length === 0 && (
              <p className="muted">还没有歌。从左侧加入可播曲目。</p>
            )}
            {state.pool.map((p) => {
              const s = catalogById(p.catalogId)
              return (
                <div key={p.catalogId} className="list-item">
                  <div>
                    <div>
                      {s?.title ?? p.catalogId}{' '}
                      <span className="muted">· {s?.artist}</span>
                    </div>
                    <div className="row" style={{ marginTop: '0.25rem' }}>
                      <span
                        className={`tag ${
                          p.prepStatus === 'ready'
                            ? 'ok'
                            : p.prepStatus === 'failed'
                              ? 'bad'
                              : 'warn'
                        }`}
                      >
                        {statusLabel(p.prepStatus)}
                      </span>
                      <label className="check" style={{ margin: 0 }}>
                        <input
                          type="checkbox"
                          checked={p.acceptGiftRequest}
                          onChange={() => toggleAcceptGift(p.catalogId)}
                        />
                        可礼物点歌
                      </label>
                    </div>
                  </div>
                  <div className="row">
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() => movePool(p.catalogId, -1)}
                    >
                      上
                    </button>
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() => movePool(p.catalogId, 1)}
                    >
                      下
                    </button>
                    <button
                      type="button"
                      className="btn danger"
                      onClick={() => removeFromPool(p.catalogId)}
                    >
                      移除
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {showErr && errs.length > 0 && (
        <div className="err-box" style={{ marginTop: '0.85rem' }}>
          {errs.join('；')}
        </div>
      )}

      <div className="actions">
        <button type="button" className="btn" onClick={() => setScreen('persona')}>
          返回人设
        </button>
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            if (canGoPrep().length) {
              setShowErr(true)
              return
            }
            setScreen('prep')
          }}
        >
          下一步：预生成
        </button>
      </div>
    </div>
  )
}

function statusLabel(s: string) {
  switch (s) {
    case 'ready':
      return '已就绪'
    case 'generating':
      return '生成中'
    case 'failed':
      return '失败'
    default:
      return '未生成'
  }
}
