import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { catalogById, hasPregenAudio, MOCK_CATALOG, songProgressMax } from '@/data/catalog'
import {
  downloadJson,
  emptyLive,
  fillTemplate,
  loadState,
  saveState,
} from '@/lib/storage'
import type {
  AppState,
  LiveEvent,
  PersonaCard,
  PoolSong,
  ScreenId,
  SessionRecord,
  SpokenLine,
} from '@/types'

type Store = {
  state: AppState
  setScreen: (s: ScreenId) => void
  updatePersona: (p: Partial<PersonaCard> | ((prev: PersonaCard) => PersonaCard)) => void
  exportPersona: () => void
  addToPool: (catalogId: string) => void
  removeFromPool: (catalogId: string) => void
  movePool: (catalogId: string, dir: -1 | 1) => void
  toggleAcceptGift: (catalogId: string) => void
  startPrepAll: () => void
  retryPrep: (catalogId: string) => void
  removeFailed: (catalogId: string) => void
  setChecklist: (patch: Partial<AppState['checklist']>) => void
  canGoPool: () => string[]
  canGoPrep: () => string[]
  canGoLive: () => string[]
  startLive: () => void
  endLive: () => void
  cutSong: () => void
  playNext: () => void
  playSong: (catalogId: string) => void
  enterInterstitial: () => void
  acceptInsert: (eventId: string) => void
  rejectRequest: (eventId: string, reason: 'no_catalog' | 'not_in_pool') => void
  ignoreEvent: (eventId: string) => void
  confirmSpeak: (text: string, eventId?: string, freeTyped?: boolean, bannedWarned?: boolean) => void
  injectMockEvent: (kind?: LiveEvent['kind']) => void
  readyPool: () => PoolSong[]
  currentSongTitle: () => string
  nextSongTitle: () => string
}

const Ctx = createContext<Store | null>(null)

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState())
  const prepTimers = useRef<number[]>([])

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    return () => {
      prepTimers.current.forEach((t) => window.clearTimeout(t))
    }
  }, [])

  const setScreen = useCallback((screen: ScreenId) => {
    setState((s) => ({ ...s, screen }))
  }, [])

  const updatePersona = useCallback(
    (p: Partial<PersonaCard> | ((prev: PersonaCard) => PersonaCard)) => {
      setState((s) => ({
        ...s,
        persona: typeof p === 'function' ? p(s.persona) : { ...s.persona, ...p },
      }))
    },
    [],
  )

  const exportPersona = useCallback(() => {
    downloadJson(`人设卡-${state.persona.name || '未命名'}.json`, state.persona)
  }, [state.persona])

  const addToPool = useCallback((catalogId: string) => {
    setState((s) => {
      if (s.pool.length >= 20) return s
      if (s.pool.some((p) => p.catalogId === catalogId)) return s
      const song = catalogById(catalogId)
      if (!song?.playable) return s
      return {
        ...s,
        pool: [
          ...s.pool,
          {
            catalogId,
            acceptGiftRequest: true,
            prepStatus: hasPregenAudio(song) ? 'ready' : 'none',
          },
        ],
      }
    })
  }, [])

  const removeFromPool = useCallback((catalogId: string) => {
    setState((s) => ({
      ...s,
      pool: s.pool.filter((p) => p.catalogId !== catalogId),
    }))
  }, [])

  const movePool = useCallback((catalogId: string, dir: -1 | 1) => {
    setState((s) => {
      const idx = s.pool.findIndex((p) => p.catalogId === catalogId)
      if (idx < 0) return s
      const next = idx + dir
      if (next < 0 || next >= s.pool.length) return s
      const pool = [...s.pool]
      const [item] = pool.splice(idx, 1)
      pool.splice(next, 0, item)
      return { ...s, pool }
    })
  }, [])

  const toggleAcceptGift = useCallback((catalogId: string) => {
    setState((s) => ({
      ...s,
      pool: s.pool.map((p) =>
        p.catalogId === catalogId
          ? { ...p, acceptGiftRequest: !p.acceptGiftRequest }
          : p,
      ),
    }))
  }, [])

  const runPrep = useCallback((catalogId: string) => {
    setState((s) => ({
      ...s,
      pool: s.pool.map((p) =>
        p.catalogId === catalogId
          ? { ...p, prepStatus: 'generating', failReason: undefined }
          : p,
      ),
    }))
    const delay = 800 + Math.random() * 1200
    const fail = hasPregenAudio(catalogById(catalogId)) ? false : Math.random() < 0.08
    const t = window.setTimeout(() => {
      setState((s) => ({
        ...s,
        pool: s.pool.map((p) =>
          p.catalogId === catalogId
            ? fail
              ? {
                  ...p,
                  prepStatus: 'failed',
                  failReason: '对嘴检查未通过（模拟失败，可重试）',
                }
              : { ...p, prepStatus: 'ready', failReason: undefined }
            : p,
        ),
      }))
    }, delay)
    prepTimers.current.push(t)
  }, [])

  const startPrepAll = useCallback(() => {
    setState((s) => {
      const targets = s.pool.filter(
        (p) => p.prepStatus === 'none' || p.prepStatus === 'failed',
      )
      targets.forEach((p, i) => {
        const t = window.setTimeout(() => runPrep(p.catalogId), i * 200)
        prepTimers.current.push(t)
      })
      return s
    })
  }, [runPrep])

  const retryPrep = useCallback(
    (catalogId: string) => {
      runPrep(catalogId)
    },
    [runPrep],
  )

  const removeFailed = useCallback((catalogId: string) => {
    setState((s) => ({
      ...s,
      pool: s.pool.filter((p) => p.catalogId !== catalogId),
    }))
  }, [])

  const setChecklist = useCallback((patch: Partial<AppState['checklist']>) => {
    setState((s) => ({ ...s, checklist: { ...s.checklist, ...patch } }))
  }, [])

  const canGoPool = useCallback(() => {
    const p = state.persona
    const errs: string[] = []
    if (!p.name.trim()) errs.push('填写人设名')
    if (!p.tagline.trim()) errs.push('填写对外一句话')
    if (!p.ageFeel.trim()) errs.push('填写年龄感')
    if (p.traits.some((t) => !t.trim())) errs.push('性格三句话写全')
    if (p.bannedTopics.length < 4) errs.push('禁说话题至少 4 条')
    if (p.encourageLines.filter(Boolean).length < 3) errs.push('鼓励话术至少 3 条')
    if (p.thankLines.filter(Boolean).length < 3) errs.push('答谢话术至少 3 条')
    if (!p.noCatalogReply.trim()) errs.push('填写曲库没有时的回复')
    if (!p.notInPoolReply.trim()) errs.push('填写歌池没有时的回复')
    if (!p.appearanceId) errs.push('选择形象')
    if (!p.voiceId) errs.push('选择声线')
    if (!p.douyinAccountNote.trim() || p.douyinAccountNote.includes('填写'))
      errs.push('填写抖音账号备注')
    if (!p.checks.appearanceMatches) errs.push('勾选形象声线与注册一致')
    if (!p.checks.bannedLoaded) errs.push('勾选禁说话题已加载')
    if (!p.checks.operatorOnDuty) errs.push('勾选本人值守')
    return errs
  }, [state.persona])

  const canGoPrep = useCallback(() => {
    const errs: string[] = []
    if (state.pool.length === 0) errs.push('歌池至少加入 1 首')
    return errs
  }, [state.pool])

  const canGoLive = useCallback(() => {
    const errs: string[] = []
    const ready = state.pool.filter((p) => p.prepStatus === 'ready')
    if (ready.length < 1) errs.push('至少 1 首预生成就绪')
    if (state.persona.registerStatus !== 'confirmed')
      errs.push('虚拟人注册状态须为「已勾选一致」')
    if (!state.checklist.aiLabelOk) errs.push('确认 AI 标识可见')
    if (!state.checklist.streamOk) errs.push('确认推流就绪（本版可勾选模拟）')
    if (!state.checklist.catalogOk) errs.push('曲库连接异常')
    if (!state.checklist.onDutyConfirm) errs.push('确认本人在席')
    return errs
  }, [state])

  const readyPool = useCallback(() => {
    return state.pool.filter((p) => p.prepStatus === 'ready')
  }, [state.pool])

  const startLive = useCallback(() => {
    const ready = state.pool.filter((p) => p.prepStatus === 'ready')
    if (ready.length === 0) return
    setState((s) => ({
      ...s,
      screen: 'live',
      live: {
        ...emptyLive(),
        phase: 'singing',
        currentCatalogId: ready[0].catalogId,
        progressSec: 0,
        startedAt: Date.now(),
        candidateHoldSec: s.live.candidateHoldSec,
      },
    }))
  }, [state.pool])

  const endLive = useCallback(() => {
    setState((s) => {
      if (!s.live.startedAt) {
        return { ...s, screen: 'record', live: emptyLive() }
      }
      const played: SessionRecord['playedOrder'] = []
      if (s.live.currentCatalogId) {
        const c = catalogById(s.live.currentCatalogId)
        played.push({
          catalogId: s.live.currentCatalogId,
          title: c?.title ?? s.live.currentCatalogId,
          fromGift: false,
        })
      }
      const record: SessionRecord = {
        startedAt: s.live.startedAt,
        endedAt: Date.now(),
        playedOrder: played,
        spoken: s.live.spoken,
        ignoredRequests: s.live.ignoredRequests,
        cutCount: s.live.cutCount,
        repliedCount: s.live.spoken.length,
        ignoredCount: s.live.events.filter((e) => e.status === 'ignored').length,
      }
      return {
        ...s,
        screen: 'record',
        lastRecord: record,
        live: emptyLive(),
      }
    })
  }, [])

  const pickNextId = useCallback(
    (s: AppState, exclude?: string | null) => {
      if (s.live.queueOverrideId) return s.live.queueOverrideId
      const ready = s.pool.filter((p) => p.prepStatus === 'ready')
      if (ready.length === 0) return null
      const cur = exclude ?? s.live.currentCatalogId
      const idx = ready.findIndex((p) => p.catalogId === cur)
      const next = ready[(idx + 1) % ready.length]
      return next?.catalogId ?? ready[0].catalogId
    },
    [],
  )

  const cutSong = useCallback(() => {
    setState((s) => {
      const nextId = pickNextId(s)
      return {
        ...s,
        live: {
          ...s.live,
          cutCount: s.live.cutCount + 1,
          phase: 'interstitial',
          currentCatalogId: null,
          progressSec: 0,
          queueOverrideId: nextId === s.live.queueOverrideId ? nextId : s.live.queueOverrideId,
        },
      }
    })
  }, [pickNextId])

  const playNext = useCallback(() => {
    setState((s) => {
      const nextId = pickNextId(s)
      if (!nextId) return s
      return {
        ...s,
        live: {
          ...s.live,
          phase: 'singing',
          currentCatalogId: nextId,
          progressSec: 0,
          queueOverrideId:
            s.live.queueOverrideId === nextId ? null : s.live.queueOverrideId,
        },
      }
    })
  }, [pickNextId])

  const playSong = useCallback((catalogId: string) => {
    setState((s) => {
      const ready = s.pool.some(
        (p) => p.catalogId === catalogId && p.prepStatus === 'ready',
      )
      if (!ready) return s
      return {
        ...s,
        live: {
          ...s.live,
          phase: 'singing',
          currentCatalogId: catalogId,
          progressSec: 0,
          queueOverrideId:
            s.live.queueOverrideId === catalogId ? null : s.live.queueOverrideId,
        },
      }
    })
  }, [])

  const enterInterstitial = useCallback(() => {
    setState((s) => ({
      ...s,
      live: {
        ...s.live,
        phase: 'interstitial',
        currentCatalogId: null,
        progressSec: 0,
      },
    }))
  }, [])

  const acceptInsert = useCallback((eventId: string) => {
    setState((s) => {
      const ev = s.live.events.find((e) => e.id === eventId)
      if (!ev?.catalogId) return s
      const inPool = s.pool.find(
        (p) =>
          p.catalogId === ev.catalogId &&
          p.prepStatus === 'ready' &&
          p.acceptGiftRequest,
      )
      if (!inPool) return s
      return {
        ...s,
        live: {
          ...s.live,
          queueOverrideId: ev.catalogId,
          events: s.live.events.map((e) =>
            e.id === eventId ? { ...e, status: 'replied' as const } : e,
          ),
        },
      }
    })
  }, [])

  const rejectRequest = useCallback(
    (eventId: string, reason: 'no_catalog' | 'not_in_pool') => {
      setState((s) => {
        const ev = s.live.events.find((e) => e.id === eventId)
        const title = ev?.songTitle ?? '未知'
        const reasonText =
          reason === 'no_catalog' ? '曲库没有' : '歌池没有'
        return {
          ...s,
          live: {
            ...s.live,
            ignoredRequests: [
              ...s.live.ignoredRequests,
              { title, reason: reasonText },
            ],
            events: s.live.events.map((e) =>
              e.id === eventId ? { ...e, status: 'pending' as const } : e,
            ),
          },
        }
      })
    },
    [],
  )

  const ignoreEvent = useCallback((eventId: string) => {
    setState((s) => ({
      ...s,
      live: {
        ...s.live,
        events: s.live.events.map((e) =>
          e.id === eventId ? { ...e, status: 'ignored' as const } : e,
        ),
      },
    }))
  }, [])

  const confirmSpeak = useCallback(
    (
      text: string,
      eventId?: string,
      freeTyped = false,
      bannedWarned = false,
    ) => {
      const line: SpokenLine = {
        at: Date.now(),
        text,
        eventId,
        freeTyped,
        bannedWarned,
      }
      setState((s) => ({
        ...s,
        live: {
          ...s.live,
          spoken: [...s.live.spoken, line],
          lastSpoken: text,
          lastSpokenAt: Date.now(),
          events: eventId
            ? s.live.events.map((e) =>
                e.id === eventId ? { ...e, status: 'replied' as const } : e,
              )
            : s.live.events,
        },
      }))
    },
    [],
  )

  const injectMockEvent = useCallback((kind?: LiveEvent['kind']) => {
    setState((s) => {
      const kinds: LiveEvent['kind'][] = [
        'danmaku',
        'gift',
        'song_request',
        'like',
        'follow',
      ]
      const k = kind ?? kinds[Math.floor(Math.random() * kinds.length)]
      const nicknames = ['阿月', '港湾', '听夜的人', '小灯', '北风']
      const nickname = nicknames[Math.floor(Math.random() * nicknames.length)]
      let ev: LiveEvent = {
        id: uid('ev'),
        at: Date.now(),
        kind: k,
        nickname,
        content: '',
        status: 'pending',
      }
      if (k === 'danmaku') {
        ev.content = ['好听！', '再来一首', '主播辛苦了', '什么时候下播'][
          Math.floor(Math.random() * 4)
        ]
      } else if (k === 'like') {
        ev.content = '点了赞'
      } else if (k === 'follow') {
        ev.content = '关注了直播间'
      } else if (k === 'gift') {
        ev.giftName = ['小心心', '抖音', '玫瑰'][Math.floor(Math.random() * 3)]
        ev.content = `送出 ${ev.giftName}`
      } else if (k === 'song_request') {
        const ready = s.pool.filter(
          (p) => p.prepStatus === 'ready' && p.acceptGiftRequest,
        )
        const outside = MOCK_CATALOG.filter(
          (c) => !s.pool.some((p) => p.catalogId === c.id),
        )
        const roll = Math.random()
        if (roll < 0.55 && ready.length) {
          const song = catalogById(
            ready[Math.floor(Math.random() * ready.length)].catalogId,
          )!
          ev.catalogId = song.id
          ev.songTitle = song.title
          ev.content = `点歌《${song.title}》`
          ev.giftName = '抖音'
        } else if (roll < 0.8 && outside.length) {
          const song = outside[Math.floor(Math.random() * outside.length)]
          ev.catalogId = song.id
          ev.songTitle = song.title
          ev.content = `点歌《${song.title}》`
          ev.giftName = '玫瑰'
        } else {
          ev.songTitle = '一首没有的歌'
          ev.content = '点歌《一首没有的歌》'
          ev.giftName = '小心心'
        }
      }
      return {
        ...s,
        live: { ...s.live, events: [ev, ...s.live.events] },
      }
    })
  }, [])

  // 演唱进度模拟
  useEffect(() => {
    if (state.screen !== 'live' || state.live.phase !== 'singing') return
    if (!state.live.currentCatalogId) return
    const song = catalogById(state.live.currentCatalogId)
    if (!song) return
    const t = window.setInterval(() => {
      setState((s) => {
        if (s.live.phase !== 'singing' || !s.live.currentCatalogId) return s
        const cur = catalogById(s.live.currentCatalogId)
        if (!cur) return s
        const next = s.live.progressSec + 1
        if (next >= songProgressMax(cur)) {
          // 试唱成片按真实时长走完；其余模拟曲最多 30 秒后进入串场
          return {
            ...s,
            live: {
              ...s.live,
              progressSec: 0,
              phase: 'interstitial',
              currentCatalogId: null,
            },
          }
        }
        return { ...s, live: { ...s.live, progressSec: next } }
      })
    }, 1000)
    return () => window.clearInterval(t)
  }, [state.screen, state.live.phase, state.live.currentCatalogId])

  const currentSongTitle = useCallback(() => {
    if (!state.live.currentCatalogId) return '—'
    return catalogById(state.live.currentCatalogId)?.title ?? '—'
  }, [state.live.currentCatalogId])

  const nextSongTitle = useCallback(() => {
    const id = state.live.queueOverrideId ?? pickNextId(state)
    if (!id) return '—'
    const title = catalogById(id)?.title ?? '—'
    return state.live.queueOverrideId ? `${title}（礼物点歌）` : title
  }, [state, pickNextId])

  const value = useMemo<Store>(
    () => ({
      state,
      setScreen,
      updatePersona,
      exportPersona,
      addToPool,
      removeFromPool,
      movePool,
      toggleAcceptGift,
      startPrepAll,
      retryPrep,
      removeFailed,
      setChecklist,
      canGoPool,
      canGoPrep,
      canGoLive,
      startLive,
      endLive,
      cutSong,
      playNext,
      playSong,
      enterInterstitial,
      acceptInsert,
      rejectRequest,
      ignoreEvent,
      confirmSpeak,
      injectMockEvent,
      readyPool,
      currentSongTitle,
      nextSongTitle,
    }),
    [
      state,
      setScreen,
      updatePersona,
      exportPersona,
      addToPool,
      removeFromPool,
      movePool,
      toggleAcceptGift,
      startPrepAll,
      retryPrep,
      removeFailed,
      setChecklist,
      canGoPool,
      canGoPrep,
      canGoLive,
      startLive,
      endLive,
      cutSong,
      playNext,
      playSong,
      enterInterstitial,
      acceptInsert,
      rejectRequest,
      ignoreEvent,
      confirmSpeak,
      injectMockEvent,
      readyPool,
      currentSongTitle,
      nextSongTitle,
    ],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}

export { fillTemplate }
