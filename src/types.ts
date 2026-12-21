export type RegisterStatus = 'unregistered' | 'pending' | 'confirmed'

export type PrepStatus = 'none' | 'generating' | 'ready' | 'failed'

export type ScreenId = 'persona' | 'pool' | 'prep' | 'checklist' | 'live' | 'record'

export type LivePhase = 'singing' | 'interstitial' | 'idle'

export type EventKind = 'danmaku' | 'like' | 'follow' | 'gift' | 'song_request' | 'system'

export type EventStatus = 'pending' | 'replied' | 'ignored'

export interface PersonaCard {
  name: string
  tagline: string
  ageFeel: string
  traits: [string, string, string]
  catchphrases: string[]
  bannedTopics: string[]
  encourageLines: string[]
  thankLines: string[]
  noCatalogReply: string
  notInPoolReply: string
  appearanceId: string
  voiceId: string
  douyinAccountNote: string
  registerStatus: RegisterStatus
  registerCheckedAt: string
  checks: {
    appearanceMatches: boolean
    bannedLoaded: boolean
    operatorOnDuty: boolean
  }
}

export interface LyricCue {
  start: number
  end: number
  text: string
}

export interface CatalogSong {
  id: string
  title: string
  artist: string
  playable: boolean
  durationSec: number
  /** 本地试唱成片。有此字段时舞台播放真实音频，而不是演示哼鸣。 */
  audioUrl?: string
  accompUrl?: string
  vocalUrl?: string
  vocalUrls?: Record<string, string>
  lyrics?: LyricCue[]
}

export interface PoolSong {
  catalogId: string
  acceptGiftRequest: boolean
  prepStatus: PrepStatus
  failReason?: string
}

export interface LiveEvent {
  id: string
  at: number
  kind: EventKind
  nickname: string
  content: string
  giftName?: string
  songTitle?: string
  catalogId?: string
  status: EventStatus
}

export interface SpokenLine {
  at: number
  text: string
  eventId?: string
  freeTyped: boolean
  bannedWarned: boolean
}

export interface SessionRecord {
  startedAt: number
  endedAt: number
  playedOrder: { catalogId: string; title: string; fromGift: boolean }[]
  spoken: SpokenLine[]
  ignoredRequests: { title: string; reason: string }[]
  cutCount: number
  repliedCount: number
  ignoredCount: number
}

export interface AppState {
  persona: PersonaCard
  pool: PoolSong[]
  screen: ScreenId
  live: {
    phase: LivePhase
    currentCatalogId: string | null
    progressSec: number
    queueOverrideId: string | null
    events: LiveEvent[]
    spoken: SpokenLine[]
    ignoredRequests: { title: string; reason: string }[]
    cutCount: number
    startedAt: number | null
    candidateHoldSec: number
    lastSpoken: string
    lastSpokenAt: number | null
  }
  lastRecord: SessionRecord | null
  checklist: {
    aiLabelOk: boolean
    streamOk: boolean
    catalogOk: boolean
    onDutyConfirm: boolean
  }
}
