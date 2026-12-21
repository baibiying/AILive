import type { AppState, PoolSong } from '@/types'
import { catalogById, hasPregenAudio } from '@/data/catalog'
import { defaultPersona } from '@/data/defaultPersona'

const KEY = 'gesheng-live-v1'

export function emptyLive() {
  return {
    phase: 'idle' as const,
    currentCatalogId: null,
    progressSec: 0,
    queueOverrideId: null,
    events: [],
    spoken: [],
    ignoredRequests: [],
    cutCount: 0,
    startedAt: null,
    candidateHoldSec: 45,
    lastSpoken: '',
    lastSpokenAt: null,
  }
}

export function defaultState(): AppState {
  return {
    persona: defaultPersona(),
    pool: [],
    screen: 'persona',
    live: emptyLive(),
    lastRecord: null,
    checklist: {
      aiLabelOk: false,
      streamOk: false,
      catalogOk: true,
      onDutyConfirm: false,
    },
  }
}

function readyIfPregenExists(pool: PoolSong[] | undefined): PoolSong[] {
  return (pool ?? []).map((item) => {
    if (item.prepStatus === 'ready') return item
    if (!hasPregenAudio(catalogById(item.catalogId))) return item
    return { ...item, prepStatus: 'ready', failReason: undefined }
  })
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw) as AppState
    return {
      ...defaultState(),
      ...parsed,
      persona: { ...defaultPersona(), ...parsed.persona },
      pool: readyIfPregenExists(parsed.pool),
      live: { ...emptyLive(), ...parsed.live },
      checklist: { ...defaultState().checklist, ...parsed.checklist },
    }
  } catch {
    return defaultState()
  }
}

export function saveState(state: AppState) {
  const toSave: AppState = {
    ...state,
    // 不把进行中的直播事件长时间堆在存储里之外的；仍保存便于刷新恢复
  }
  localStorage.setItem(KEY, JSON.stringify(toSave))
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function fillTemplate(
  template: string,
  vars: { nickname?: string; songTitle?: string },
) {
  return template
    .replaceAll('{昵称}', vars.nickname ?? '这位朋友')
    .replaceAll('{歌名}', vars.songTitle ?? '这首歌')
}
