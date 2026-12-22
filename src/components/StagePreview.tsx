import { Live2DHost } from '@/components/Live2DHost'
import {
  APPEARANCE_OPTIONS,
  catalogById,
  currentLyric,
  hasPregenAudio,
  VOICE_OPTIONS,
} from '@/data/catalog'
import { useAvatarPerformance } from '@/hooks/useAvatarPerformance'
import {
  startPregenVocal,
  stopPregenVocal,
} from '@/lib/avatarAudio'
import type { LivePhase } from '@/types'

export function StagePreview({
  personaName,
  appearanceId,
  voiceId,
  phase,
  catalogId,
  songTitle,
  progressSec = 0,
  progressLabel,
  lastSpoken,
  lastSpokenAt,
  audioEnabled = false,
  showAudioButton = true,
  variant = 'console',
}: {
  personaName: string
  appearanceId: string
  voiceId?: string
  phase: LivePhase
  catalogId: string | null
  songTitle: string
  progressSec?: number
  progressLabel: string
  lastSpoken?: string
  lastSpokenAt?: number | null
  audioEnabled?: boolean
  showAudioButton?: boolean
  variant?: 'console' | 'live'
}) {
  const look =
    APPEARANCE_OPTIONS.find((a) => a.id === appearanceId)?.label ?? appearanceId
  const voice =
    VOICE_OPTIONS.find((v) => v.id === voiceId)?.label ?? voiceId ?? '未选声线'
  const singing = phase === 'singing'
  const song = catalogId ? catalogById(catalogId) : null
  const realTrack = hasPregenAudio(song)
  const lyric = singing ? currentLyric(song, progressSec) : null
  const speaking = Boolean(lastSpoken)
  const { mouthOpen } = useAvatarPerformance({
    enabled: audioEnabled,
    phase,
    catalogId,
    lastSpoken: lastSpoken ?? '',
    lastSpokenAt: lastSpokenAt ?? null,
    voiceId,
  })

  if (variant === 'live') {
    const showLyric = Boolean(lyric && lyric.current !== '前奏' && lyric.current !== '间奏')
    return (
      <div className={`stage stage-live${singing ? ' singing' : ''}`} data-look={appearanceId}>
        <div className="stage-badge">人工智能生成</div>
        <Live2DHost
          mouthOpen={audioEnabled ? mouthOpen : speaking ? 0.45 : 0}
          singing={singing}
          portrait
        />
        {singing && (
          <div className="dy-lyrics">
            {showLyric && lyric ? (
              <>
                <div className="dy-lyric-current">{lyric.current}</div>
                {lyric.next && lyric.next !== '间奏' && (
                  <div className="dy-lyric-next">{lyric.next}</div>
                )}
              </>
            ) : (
              <div className="dy-lyric-next">{lyric?.current === '间奏' ? '间奏' : '前奏'}</div>
            )}
            <div className="dy-song">《{songTitle}》</div>
          </div>
        )}
        {phase === 'interstitial' && lastSpoken && (
          <div className="dy-lyrics">
            <div className="dy-lyric-current">{lastSpoken}</div>
          </div>
        )}
        {showAudioButton && singing && (
          <button
            type="button"
            className="btn primary dy-audio"
            onClick={() => {
              stopPregenVocal()
              if (catalogId) void startPregenVocal(catalogId, voiceId)
            }}
          >
            听不到？点此开启声音
          </button>
        )}
      </div>
    )
  }

  return (
    <div
      className={`stage${singing ? ' singing' : ''}${phase === 'interstitial' ? ' interstitial' : ''}`}
      data-look={appearanceId}
    >
      <div className="stage-badge">人工智能生成</div>
      <Live2DHost
        mouthOpen={audioEnabled ? mouthOpen : speaking ? 0.45 : 0}
        singing={singing}
      />
      <div className="stage-caption">
        <div className="stage-name">{personaName || '未命名人设'}</div>
        <div className="stage-look">
          Live2D 样例形象 Hiyori（临时） · {voice}
        </div>
        <div className="muted" style={{ fontSize: '0.78rem' }}>
          正式人设须换成原创模型。当前 {look} 仅作人设卡选项保留。
        </div>
        {singing && (
          <div className="stage-nowplaying">
            <div className="stage-nowlabel">正在播放</div>
            <div className="stage-nowtitle">《{songTitle}》</div>
            <div className="muted" style={{ fontSize: '0.8rem' }}>
              {progressLabel}
              {realTrack
                ? ' · 伴奏 + AI 分身人设声线演唱'
                : ' · 预生成演示哼鸣，非正式曲库原唱'}
            </div>
          </div>
        )}
        {singing && lyric && (
          <div className="stage-lyrics">
            <div className="stage-lyric-current">{lyric.current}</div>
            {lyric.next && <div className="stage-lyric-next">{lyric.next}</div>}
          </div>
        )}
        {phase === 'interstitial' && (
          <div className="stage-nowline">串场中 · 等待你在控制台确认下一句</div>
        )}
        {phase === 'idle' && (
          <div className="stage-nowline">待命 · 请先在控制台开始直播</div>
        )}
        {lastSpoken && <div className="stage-speech">{lastSpoken}</div>}
        {showAudioButton && singing && (
          <button
            type="button"
            className="btn primary"
            style={{ marginTop: '0.45rem' }}
            onClick={() => {
              stopPregenVocal()
              if (catalogId) void startPregenVocal(catalogId, voiceId)
            }}
          >
            听不到？点此开启声音
          </button>
        )}
      </div>
    </div>
  )
}
