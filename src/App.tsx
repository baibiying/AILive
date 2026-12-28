import { useEffect, useMemo, useState } from 'react'
import {
  EAT_HOLD_MS,
  FOODS,
  loadState,
  matchFood,
  pushEvent,
  saveState,
  type CatAction,
  type LiveState,
} from './liveState'

function trigger(state: LiveState, action: CatAction, caption: string, food = ''): LiveState {
  return pushEvent(
    {
      ...state,
      action,
      food,
      caption,
      seq: state.seq + 1,
      at: Date.now(),
    },
    caption,
  )
}

export default function App() {
  const [state, setState] = useState<LiveState>(() => loadState())
  const [comment, setComment] = useState('')
  const stageUrl = useMemo(() => `${window.location.origin}/?stage=1&clean=1`, [])

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    const refresh = () => setState(loadState())
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [])

  useEffect(() => {
    if (state.action === 'idle' || state.at === 0) return
    const holdMs = state.action === 'eat' ? EAT_HOLD_MS + 8000 : 4000
    const timer = window.setTimeout(() => {
      setState((prev) => (prev.seq === state.seq ? { ...prev, action: 'idle', caption: '', food: '' } : prev))
    }, holdMs)
    return () => window.clearTimeout(timer)
  }, [state.action, state.at, state.seq])

  function applyComment(raw: string) {
    const text = raw.trim()
    if (!text) return
    if (text.includes('888')) {
      setState((prev) => trigger(prev, 'wipe', '发送888，擦擦嘴'))
    } else if (text.includes('关注')) {
      setState((prev) => trigger(prev, 'thanks', '谢谢关注'))
    } else {
      const food = matchFood(text)
      if (food) setState((prev) => trigger(prev, 'eat', `来一份${food}`, food))
      else setState((prev) => pushEvent(prev, `收到评论：${text}`))
    }
    setComment('')
  }

  return (
    <div className="console">
      <header className="console-head">
        <div>
          <h1>猫火锅</h1>
          <p>没礼物时，猫会放慢速度，先多次看镜头，再多次双手合十，然后多次流泪。确认互动礼物后，对应吃饭片段也会放慢并循环大约 45 秒，然后再回到等待画面。</p>
        </div>
        <button
          type="button"
          className={state.live ? 'btn danger' : 'btn primary'}
          onClick={() =>
            setState((prev) =>
              pushEvent({ ...prev, live: !prev.live }, prev.live ? '已结束本场' : '已开播'),
            )
          }
        >
          {state.live ? '结束直播' : '开始直播'}
        </button>
      </header>

      <section className="panel">
        <h2>采集地址</h2>
        <p>直播伴侣采集这个页面，画布用 1080×1920。</p>
        <code>{stageUrl}</code>
        <a className="btn" href={stageUrl} target="_blank" rel="noreferrer">
          打开舞台
        </a>
      </section>

      <section className="panel">
        <h2>互动</h2>
        <p>观众发出对应内容后，你在这里点一下，舞台上的猫才会吃对应的菜。</p>
        <div className="actions">
          <button type="button" className="btn" onClick={() => setState((prev) => trigger(prev, 'wipe', '发送888，擦擦嘴'))}>
            888 · 擦擦嘴
          </button>
          <button type="button" className="btn" onClick={() => setState((prev) => trigger(prev, 'thanks', '谢谢关注'))}>
            关注 · 谢谢你
          </button>
          {FOODS.map((food) => (
            <button
              key={food}
              type="button"
              className="btn"
              onClick={() => setState((prev) => trigger(prev, 'eat', `来一份${food}`, food))}
            >
              礼物 · {food}
            </button>
          ))}
        </div>
        <form
          className="comment-form"
          onSubmit={(event) => {
            event.preventDefault()
            applyComment(comment)
          }}
        >
          <input
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="输入评论，例如 大虾、榴莲、鱼"
          />
          <button type="submit" className="btn primary">
            确认并表演
          </button>
        </form>
      </section>

      <section className="panel">
        <h2>最近互动</h2>
        {state.events.length === 0 ? <p className="muted">还没有互动。</p> : null}
        <ul className="event-list">
          {state.events.map((event) => (
            <li key={event.id}>
              <span>{new Date(event.at).toLocaleTimeString()}</span>
              {event.text}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
