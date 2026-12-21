import { catalogById, hasPregenAudio } from '@/data/catalog'
import { useStore } from '@/store'

export function PrepScreen() {
  const {
    state,
    startPrepAll,
    retryPrep,
    removeFailed,
    setScreen,
  } = useStore()

  const ready = state.pool.filter((p) => p.prepStatus === 'ready').length
  const total = state.pool.length
  const generating = state.pool.some((p) => p.prepStatus === 'generating')
  const failed = state.pool.filter((p) => p.prepStatus === 'failed')

  return (
    <div className="panel">
      <h1>预生成演唱</h1>
      <p className="muted">
        开播前把今晚歌池备好。《茉莉花》试唱样例已有成片，加入歌池即就绪；其余模拟曲仍需点生成，播放的是演示哼鸣。粉丝只能点已就绪的歌。
      </p>

      <div style={{ margin: '1rem 0' }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <strong>
            进度 {ready}/{total}
          </strong>
          {generating && <span className="tag warn">生成中…</span>}
        </div>
        <div className="progress" style={{ marginTop: '0.5rem' }}>
          <span
            style={{
              width: total ? `${(ready / total) * 100}%` : '0%',
            }}
          />
        </div>
      </div>

      <div className="list">
        {state.pool.map((p) => {
          const s = catalogById(p.catalogId)
          return (
            <div key={p.catalogId} className="list-item">
              <div>
                <div>
                  {s?.title} <span className="muted">· {s?.artist}</span>
                  {hasPregenAudio(s) ? ' · 试唱成片' : ''}
                </div>
                <span
                  className={`tag ${
                    p.prepStatus === 'ready'
                      ? 'ok'
                      : p.prepStatus === 'failed'
                        ? 'bad'
                        : 'warn'
                  }`}
                >
                  {p.prepStatus === 'ready'
                    ? '已就绪'
                    : p.prepStatus === 'generating'
                      ? '生成中'
                      : p.prepStatus === 'failed'
                        ? '失败'
                        : '未生成'}
                </span>
                {p.failReason && (
                  <div className="muted" style={{ marginTop: '0.25rem' }}>
                    {p.failReason}
                  </div>
                )}
              </div>
              <div className="row">
                {(p.prepStatus === 'none' || p.prepStatus === 'failed') && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => retryPrep(p.catalogId)}
                  >
                    {p.prepStatus === 'failed' ? '重试' : '生成'}
                  </button>
                )}
                {p.prepStatus === 'failed' && (
                  <button
                    type="button"
                    className="btn danger"
                    onClick={() => removeFailed(p.catalogId)}
                  >
                    从歌池删除
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {failed.length > 0 && (
        <div className="err-box" style={{ marginTop: '0.85rem' }}>
          {failed.length} 首失败。可重试或删除，避免带着坏片开播。
        </div>
      )}

      <div className="actions">
        <button type="button" className="btn" onClick={() => setScreen('pool')}>
          返回歌池
        </button>
        <button
          type="button"
          className="btn"
          onClick={startPrepAll}
          disabled={generating || total === 0}
        >
          开始 / 继续生成
        </button>
        <button
          type="button"
          className="btn primary"
          disabled={ready < 1}
          onClick={() => setScreen('checklist')}
        >
          下一步：开播检查
        </button>
      </div>
    </div>
  )
}
