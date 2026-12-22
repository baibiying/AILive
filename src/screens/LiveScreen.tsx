import { useEffect, useMemo, useState } from 'react'
import { StagePreview } from '@/components/StagePreview'
import { catalogById, currentLyric, hasPregenAudio, songProgressMax } from '@/data/catalog'
import { fillTemplate, useStore } from '@/store'
import type { LiveEvent } from '@/types'

export function LiveScreen() {
  const {
    state,
    cutSong,
    playNext,
    playSong,
    enterInterstitial,
    acceptInsert,
    ignoreEvent,
    confirmSpeak,
    injectMockEvent,
    endLive,
    currentSongTitle,
    nextSongTitle,
  } = useStore()

  const [draft, setDraft] = useState('')
  const [activeEventId, setActiveEventId] = useState<string | undefined>()
  const [freeTyped, setFreeTyped] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [bannedHit, setBannedHit] = useState(false)
  const [stageOwnsAudio, setStageOwnsAudio] = useState(
    () => localStorage.getItem('gesheng-stage-audio') === '1',
  )

  const pendingTop = state.live.events
    .filter(
      (e) =>
        e.status === 'pending' &&
        (e.kind === 'gift' || e.kind === 'song_request'),
    )
    .slice(0, 5)

  const activeEvent = state.live.events.find((e) => e.id === activeEventId)

  const candidates = useMemo(() => {
    const p = state.persona
    const ev = activeEvent
    const lines: string[] = []
    if (!ev) {
      return p.encourageLines.filter(Boolean).slice(0, 5)
    }
    if (ev.kind === 'gift' || ev.kind === 'song_request') {
      const inReady = state.pool.some(
        (x) =>
          x.catalogId === ev.catalogId &&
          x.prepStatus === 'ready' &&
          x.acceptGiftRequest,
      )
      const inCatalog = ev.catalogId
        ? Boolean(catalogById(ev.catalogId)?.playable)
        : false
      if (ev.kind === 'song_request' && ev.catalogId && inReady) {
        lines.push(
          ...p.thankLines.map((t) =>
            fillTemplate(t, {
              nickname: ev.nickname,
              songTitle: ev.songTitle,
            }),
          ),
        )
      } else if (ev.kind === 'song_request' && !inCatalog) {
        lines.push(p.noCatalogReply)
      } else if (ev.kind === 'song_request' && !inReady) {
        lines.push(p.notInPoolReply)
      } else {
        lines.push(
          ...p.thankLines.map((t) =>
            fillTemplate(t, {
              nickname: ev.nickname,
              songTitle: ev.songTitle,
            }),
          ),
        )
      }
    } else if (ev.kind === 'like' || ev.kind === 'follow') {
      lines.push(...p.encourageLines)
    } else {
      lines.push(...p.thankLines.map((t) => fillTemplate(t, { nickname: ev.nickname })))
      lines.push(...p.catchphrases)
    }
    return [...new Set(lines.filter(Boolean))].slice(0, 5)
  }, [activeEvent, state.persona, state.pool])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(t)
  }, [toast])

  useEffect(() => {
    const t = window.setInterval(() => {
      setStageOwnsAudio(localStorage.getItem('gesheng-stage-audio') === '1')
    }, 400)
    return () => window.clearInterval(t)
  }, [])

  const checkBanned = (text: string) => {
    const hit = state.persona.bannedTopics.some(
      (b) => b.trim() && text.includes(b.trim()),
    )
    setBannedHit(hit)
    return hit
  }

  const onConfirm = () => {
    const text = draft.trim()
    if (!text) return
    const warned = checkBanned(text)
    if (warned) {
      const ok = window.confirm(
        '这句话命中禁说话题关键词。仍要确认发出吗？记录会标记「经提示后发出」。',
      )
      if (!ok) return
    }
    confirmSpeak(text, activeEventId, freeTyped, warned)
    setToast(`虚拟人说：${text}`)
    setDraft('')
    setFreeTyped(false)
    setBannedHit(false)
    setActiveEventId(undefined)
  }

  const song = state.live.currentCatalogId
    ? catalogById(state.live.currentCatalogId)
    : null
  const progressMax = song ? songProgressMax(song) : 30
  const realTrack = hasPregenAudio(song)
  const pct = song ? (state.live.progressSec / progressMax) * 100 : 0

  const phaseLabel =
    state.live.phase === 'singing'
      ? '演唱中'
      : state.live.phase === 'interstitial'
        ? '串场中'
        : '待命'

  return (
    <div>
      <div className="live-notice">
        本页是<strong>控制台</strong>。观众画面请另开{' '}
        <a href="?stage=1" target="_blank" rel="noreferrer">
          舞台页 ?stage=1
        </a>
        ，用 OBS 虚拟摄像推进抖音直播伴侣（步骤见文档《抖音试播接入》）。
        AI 分身直播：无人出镜。口型跟预生成演唱和你确认后的口播走。舞台页开着并允许声音时，由舞台出声，避免两头发声。
      </div>

      <div className="stage-console-portrait">
        <StagePreview
          personaName={state.persona.name}
          appearanceId={state.persona.appearanceId}
          voiceId={state.persona.voiceId}
          phase={state.live.phase}
          catalogId={state.live.currentCatalogId}
          songTitle={currentSongTitle()}
          progressSec={state.live.progressSec}
          progressLabel={`${realTrack ? '演唱' : '演示'} ${state.live.progressSec}s / ${progressMax}s`}
          lastSpoken={
            state.live.lastSpokenAt && Date.now() - state.live.lastSpokenAt < 8000
              ? state.live.lastSpoken
              : ''
          }
          lastSpokenAt={state.live.lastSpokenAt}
          audioEnabled={!stageOwnsAudio}
          showAudioButton={false}
          variant="live"
        />
      </div>

      <div className="live-layout" style={{ marginTop: '0.85rem' }}>
        <section className="live-col">
          <h2>演唱与歌池</h2>
          <div>
            <div className="muted">状态</div>
            <strong>{phaseLabel}</strong>
          </div>
          <div>
            <div className="muted">正在唱</div>
            <strong>
              {state.live.phase === 'singing' ? `正在播放《${currentSongTitle()}》` : currentSongTitle()}
            </strong>
            {song && (
              <>
                <div className="progress" style={{ marginTop: '0.45rem' }}>
                  <span style={{ width: `${pct}%` }} />
                </div>
                <div className="muted" style={{ fontSize: '0.8rem' }}>
                  {realTrack ? '伴奏 + AI 分身演唱' : '演示进度'} {state.live.progressSec}s / {progressMax}s（足时进串场）
                </div>
                {realTrack && state.live.phase === 'singing' && (
                  <div className="live-lyrics">
                    {song.lyrics?.map((line, i) => {
                      const cue = currentLyric(song, state.live.progressSec)
                      const active = cue?.index === i
                      return (
                        <div
                          key={`${line.start}-${line.text}`}
                          className={`live-lyric${active ? ' active' : ''}`}
                        >
                          {line.text}
                        </div>
                      )
                    })}
                  </div>
                )}
              </>
            )}
          </div>
          <div>
            <div className="muted">下一首</div>
            <strong>{nextSongTitle()}</strong>
          </div>
          <div className="row">
            <button type="button" className="btn" onClick={cutSong}>
              切歌 → 串场
            </button>
            <button type="button" className="btn" onClick={enterInterstitial}>
              进入串场
            </button>
            <button type="button" className="btn primary" onClick={playNext}>
              播下一首
            </button>
          </div>
          <div>
            <div className="muted" style={{ marginBottom: '0.35rem' }}>
              已就绪歌池 · 点歌名即可唱这首
            </div>
            <div className="list" style={{ maxHeight: 240 }}>
              {state.pool
                .filter((p) => p.prepStatus === 'ready')
                .map((p) => {
                  const s = catalogById(p.catalogId)
                  const cur = p.catalogId === state.live.currentCatalogId
                  const q = p.catalogId === state.live.queueOverrideId
                  return (
                    <button
                      key={p.catalogId}
                      type="button"
                      className={`list-item song-pick${cur ? ' current' : ''}`}
                      onClick={() => playSong(p.catalogId)}
                    >
                      <span>
                        {s?.title}
                        {cur ? ' · 当前' : ''}
                        {q ? ' · 插队' : ''}
                      </span>
                      <span className="muted">{cur ? '重唱' : '唱这首'}</span>
                    </button>
                  )
                })}
            </div>
          </div>
          <div className="bottom-status">
            <span className="lamp on">
              <i />
              注册
            </span>
            <span className="lamp on">
              <i />
              AI 标识
            </span>
            <span className="lamp on">
              <i />
              曲库
            </span>
            <span className="lamp on">
              <i />
              推流（模拟）
            </span>
          </div>
        </section>

        <section className="live-col">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2>事件流</h2>
            <div className="row">
              <button
                type="button"
                className="btn"
                onClick={() => injectMockEvent()}
              >
                模拟一条
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => injectMockEvent('song_request')}
              >
                模拟点歌
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => injectMockEvent('gift')}
              >
                模拟礼物
              </button>
            </div>
          </div>

          {pendingTop.length > 0 && (
            <div>
              <div className="muted">置顶 · 礼物 / 点歌</div>
              {pendingTop.map((e) => (
                <EventRow
                  key={e.id}
                  event={e}
                  selected={activeEventId === e.id}
                  onSelect={() => {
                    setActiveEventId(e.id)
                    setDraft('')
                    setFreeTyped(false)
                  }}
                  onAccept={() => {
                    acceptInsert(e.id)
                    setActiveEventId(e.id)
                    const line = fillTemplate(
                      state.persona.thankLines[1] ||
                        state.persona.thankLines[0] ||
                        '收到点歌',
                      { nickname: e.nickname, songTitle: e.songTitle },
                    )
                    setDraft(line)
                    setFreeTyped(false)
                  }}
                  onIgnore={() => ignoreEvent(e.id)}
                  canAccept={Boolean(
                    e.catalogId &&
                      state.pool.some(
                        (p) =>
                          p.catalogId === e.catalogId &&
                          p.prepStatus === 'ready' &&
                          p.acceptGiftRequest,
                      ),
                  )}
                />
              ))}
            </div>
          )}

          <div className="list" style={{ maxHeight: 420 }}>
            {state.live.events.length === 0 && (
              <p className="muted">暂无事件。点「模拟一条」走通回复流程。</p>
            )}
            {state.live.events.map((e) => (
              <button
                key={e.id}
                type="button"
                className={`event ${e.kind} ${e.status}`}
                style={{ width: '100%', textAlign: 'left' }}
                onClick={() => {
                  setActiveEventId(e.id)
                  setDraft('')
                  setFreeTyped(false)
                }}
              >
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <strong>{e.nickname}</strong>
                  <span className="tag">{statusLabel(e.status)}</span>
                </div>
                <div>
                  [{kindLabel(e.kind)}] {e.content}
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="live-col">
          <h2>回复</h2>
          <p className="muted" style={{ margin: 0 }}>
            点候选或自己打字，必须再点确认，虚拟人才说出口。无自动发送。
          </p>
          {activeEvent && (
            <div className="muted">
              针对：{activeEvent.nickname} · {activeEvent.content}
            </div>
          )}
          <div className="row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            {candidates.map((c) => (
              <button
                key={c}
                type="button"
                className="candidate"
                onClick={() => {
                  setDraft(c)
                  setFreeTyped(false)
                  checkBanned(c)
                }}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="field">
            <label>待确认（可改字 / 自由打字）</label>
            <textarea
              rows={3}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value)
                setFreeTyped(true)
                checkBanned(e.target.value)
              }}
              placeholder="写好后点确认"
            />
          </div>
          {bannedHit && (
            <div className="err-box">命中禁说话题关键词，确认时会再提示一次。</div>
          )}
          <div className="actions" style={{ marginTop: 0 }}>
            <button
              type="button"
              className="btn primary"
              disabled={!draft.trim()}
              onClick={onConfirm}
            >
              确认并让虚拟人说
            </button>
            <button
              type="button"
              className="btn"
              disabled={!activeEventId}
              onClick={() => {
                if (activeEventId) ignoreEvent(activeEventId)
                setActiveEventId(undefined)
                setDraft('')
              }}
            >
              忽略此事
            </button>
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                setDraft('')
                setFreeTyped(false)
                setBannedHit(false)
              }}
            >
              清空编辑
            </button>
          </div>
          <div className="muted" style={{ fontSize: '0.8rem' }}>
            候选保留 {state.live.candidateHoldSec}s 未点则不回（超时逻辑可后续接计时器）。
          </div>
          <button type="button" className="btn danger" onClick={endLive}>
            结束直播 → 本场记录
          </button>
        </section>
      </div>

      {toast && <div className="spoken-toast">{toast}</div>}
    </div>
  )
}

function EventRow({
  event,
  selected,
  onSelect,
  onAccept,
  onIgnore,
  canAccept,
}: {
  event: LiveEvent
  selected: boolean
  onSelect: () => void
  onAccept: () => void
  onIgnore: () => void
  canAccept: boolean
}) {
  return (
    <div
      className={`event ${event.kind} pending`}
      style={{
        marginTop: '0.4rem',
        outline: selected ? '1px solid var(--accent)' : undefined,
      }}
    >
      <div onClick={onSelect} style={{ cursor: 'pointer' }}>
        <strong>{event.nickname}</strong> {event.content}
      </div>
      <div className="row" style={{ marginTop: '0.35rem' }}>
        {event.kind === 'song_request' && (
          <button
            type="button"
            className="btn primary"
            disabled={!canAccept}
            onClick={onAccept}
          >
            接受插队
          </button>
        )}
        <button type="button" className="btn" onClick={onSelect}>
          准备回复
        </button>
        <button type="button" className="btn ghost" onClick={onIgnore}>
          忽略
        </button>
      </div>
    </div>
  )
}

function kindLabel(k: LiveEvent['kind']) {
  switch (k) {
    case 'danmaku':
      return '弹幕'
    case 'gift':
      return '礼物'
    case 'song_request':
      return '点歌'
    case 'like':
      return '点赞'
    case 'follow':
      return '关注'
    default:
      return '系统'
  }
}

function statusLabel(s: LiveEvent['status']) {
  switch (s) {
    case 'replied':
      return '已回复'
    case 'ignored':
      return '已忽略'
    default:
      return '待处理'
  }
}
