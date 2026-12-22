import { useEffect, useState } from 'react'
import { StagePreview } from '@/components/StagePreview'
import { catalogById, hasPregenAudio } from '@/data/catalog'
import { loadState } from '@/lib/storage'
import type { AppState } from '@/types'

export function StagePage() {
  const [state, setState] = useState<AppState>(() => loadState())
  const [armed, setArmed] = useState(false)
  const clean = new URLSearchParams(window.location.search).has('clean')

  useEffect(() => {
    const refresh = () => setState(loadState())
    const t = window.setInterval(refresh, 300)
    return () => window.clearInterval(t)
  }, [])

  useEffect(() => {
    localStorage.setItem('gesheng-stage-audio', armed ? '1' : '0')
    return () => localStorage.setItem('gesheng-stage-audio', '0')
  }, [armed])

  const song =
    state.live.currentCatalogId && state.live.phase === 'singing'
      ? catalogById(state.live.currentCatalogId)
      : undefined

  const liveStarted = state.live.startedAt != null || state.live.phase !== 'idle'
  const speakingFresh =
    state.live.lastSpokenAt != null &&
    Date.now() - state.live.lastSpokenAt < 8000

  return (
    <div className={`stage-page stage-page-live${clean || liveStarted ? ' stage-page-clean' : ''}`}>
      {!clean && !liveStarted && (
        <>
          <header className="stage-header">
            <div>
              <strong>歌生 · 观众舞台</strong>
              <span className="muted"> · AI 分身直播画面，无人出镜</span>
            </div>
            <a className="btn" href="/">
              打开控制台
            </a>
          </header>
          <div className="live-notice">
            口型跟预生成演唱 / 你确认后的口播走；眨眼和呼吸是循环动画。先在控制台开播，再点允许声音。
          </div>
        </>
      )}

      {!armed && (
        <button
          type="button"
          className="btn primary stage-arm"
          onClick={() => setArmed(true)}
        >
          允许舞台声音（采集前点一次）
        </button>
      )}

      <StagePreview
        personaName={state.persona.name || '歌生'}
        appearanceId={state.persona.appearanceId}
        voiceId={state.persona.voiceId}
        phase={state.live.phase}
        catalogId={state.live.currentCatalogId}
        songTitle={song?.title ?? '—'}
        progressSec={state.live.progressSec}
        progressLabel={
          state.live.phase === 'singing'
            ? `${hasPregenAudio(song) ? '演唱' : '演示'} ${state.live.progressSec}s`
            : state.live.phase === 'interstitial'
              ? '串场'
              : '待命'
        }
        lastSpoken={speakingFresh ? state.live.lastSpoken : ''}
        lastSpokenAt={speakingFresh ? state.live.lastSpokenAt : null}
        audioEnabled={armed}
        showAudioButton={armed && !clean}
        variant="live"
      />
    </div>
  )
}
