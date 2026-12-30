import { useEffect, useMemo, useState } from 'react'
import {
  EAT_HOLD_MS,
  FOODS,
  REACTION_HOLD_MS,
  loadState,
  matchFood,
  pullState,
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

  async function openStageWindow() {
    try {
      const res = await fetch('/__ailive/open-stage', { method: 'POST' })
      if (res.ok) return
    } catch {
      // Fall through to a normal popup if the local launcher is unavailable.
    }
    const height = Math.min(800, Math.max(640, window.screen.availHeight - 72))
    const width = Math.round((height * 9) / 16)
    const left = Math.max(0, window.screenX + 48)
    const top = Math.max(0, window.screenY + 24)
    window.open(
      stageUrl,
      'cat-hotpot-stage',
      `popup=yes,width=${width},height=${height},left=${left},top=${top}`,
    )
  }

  async function closeStageWindow() {
    try {
      await fetch('/__ailive/close-stage', { method: 'POST' })
    } catch {
      // The stage window is already gone or the local launcher is unavailable.
    }
  }

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    const refresh = () => {
      void pullState().then((next) => setState((prev) => (prev.seq === next.seq && prev.live === next.live && prev.action === next.action && prev.caption === next.caption && prev.at === next.at ? prev : next)))
    }
    refresh()
    const timer = window.setInterval(refresh, 200)
    window.addEventListener('storage', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  useEffect(() => {
    if (state.action === 'idle' || state.at === 0) return
    const holdMs = state.action === 'eat' ? EAT_HOLD_MS + 8000 : REACTION_HOLD_MS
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
          <p>没礼物时，猫会放慢速度循环等待画面。确认互动后，舞台会播放对应片段：吃饭大约循环 45 秒，发送 888 会擦擦嘴，关注会谢谢你，然后再回到等待画面。</p>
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
        <p>手机开播时，用 Safari 打开舞台页，点分享并「添加到主屏幕」，再从主屏幕图标进入。先点「点击开启声音」，然后开始录屏直播。不要直接用 Safari 开播，否则画面里会留下网址栏。舞台地址是手机和这台电脑同一 Wi‑Fi 下的局域网地址，页面末尾带 `?stage=1&clean=1`。</p>
        <div className="actions">
          <button type="button" className="btn" onClick={() => void openStageWindow()}>
            打开舞台
          </button>
          <button type="button" className="btn danger" onClick={() => void closeStageWindow()}>
            关闭舞台
          </button>
        </div>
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
            placeholder="输入评论，例如 大虾、豆腐、888"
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
