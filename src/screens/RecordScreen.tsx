import { downloadJson } from '@/lib/storage'
import { useStore } from '@/store'

export function RecordScreen() {
  const { state, setScreen } = useStore()
  const r = state.lastRecord

  if (!r) {
    return (
      <div className="panel">
        <h1>本场记录</h1>
        <p className="muted">还没有结束过的场次。先走完开播检查进入直播，再点结束直播。</p>
        <div className="actions">
          <button type="button" className="btn" onClick={() => setScreen('persona')}>
            回到人设
          </button>
          <button type="button" className="btn primary" onClick={() => setScreen('checklist')}>
            去开播检查
          </button>
        </div>
      </div>
    )
  }

  const mins = Math.max(1, Math.round((r.endedAt - r.startedAt) / 60000))

  return (
    <div className="panel">
      <h1>本场记录</h1>
      <p className="muted">
        时长约 {mins} 分钟 · 确认回复 {r.repliedCount} · 忽略 {r.ignoredCount} ·
        切歌 {r.cutCount}
      </p>

      <div className="grid-2" style={{ marginTop: '1rem' }}>
        <div>
          <h2>你发出的句子</h2>
          <div className="list">
            {r.spoken.length === 0 && <p className="muted">本场没有确认发出的话。</p>}
            {r.spoken.map((s, i) => (
              <div key={i} className="list-item">
                <div>
                  <div>{s.text}</div>
                  <div className="muted" style={{ fontSize: '0.8rem' }}>
                    {new Date(s.at).toLocaleTimeString()}
                    {s.freeTyped ? ' · 自由打字' : ' · 模板'}
                    {s.bannedWarned ? ' · 经禁说提示' : ''}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h2>未唱的点歌</h2>
          <div className="list">
            {r.ignoredRequests.length === 0 && (
              <p className="muted">没有记录到未唱点歌。</p>
            )}
            {r.ignoredRequests.map((x, i) => (
              <div key={i} className="list-item">
                <span>《{x.title}》</span>
                <span className="tag bad">{x.reason}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="actions">
        <button
          type="button"
          className="btn"
          onClick={() =>
            downloadJson(
              `本场记录-${new Date(r.startedAt).toISOString().slice(0, 10)}.json`,
              r,
            )
          }
        >
          导出本场记录
        </button>
        <button type="button" className="btn" onClick={() => setScreen('pool')}>
          用本场歌池再开一场
        </button>
        <button type="button" className="btn primary" onClick={() => setScreen('persona')}>
          回到人设
        </button>
      </div>
    </div>
  )
}
