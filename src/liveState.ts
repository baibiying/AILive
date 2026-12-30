export type CatAction = 'idle' | 'eat' | 'wipe' | 'thanks'

export type LiveEvent = {
  id: string
  at: number
  text: string
}

export type LiveState = {
  live: boolean
  action: CatAction
  food: string
  caption: string
  seq: number
  at: number
  events: LiveEvent[]
}

export const STORAGE_KEY = 'cat-hotpot-live-v1'

export const FOODS = ['生菜', '大虾', '牛肉卷', '豆腐', '金针菇'] as const

export type FoodName = (typeof FOODS)[number]

const CLIP_VERSION = 'kling-v5'

export const CLIP_RATE = 0.6
export const IDLE_REPEATS = 1
export const IDLE_CLIPS = [`/cat/clips/wait-meifanchi.mp4?v=${CLIP_VERSION}`] as const
export const WAIT_CLIP = IDLE_CLIPS[0]
export const WIPE_CLIP = `/cat/clips/wipe-zui.mp4?v=${CLIP_VERSION}`
export const THANKS_CLIP = `/cat/clips/thanks.mp4?v=${CLIP_VERSION}`

export const EAT_HOLD_MS = 45_000
export const REACTION_HOLD_MS = 12_000

export const FOOD_CLIPS: Record<FoodName, string> = {
  生菜: `/cat/clips/eat-shengcai.mp4?v=${CLIP_VERSION}`,
  大虾: `/cat/clips/eat-daxia.mp4?v=${CLIP_VERSION}`,
  牛肉卷: `/cat/clips/eat-niurou.mp4?v=${CLIP_VERSION}`,
  豆腐: `/cat/clips/eat-doufu.mp4?v=${CLIP_VERSION}`,
  金针菇: `/cat/clips/eat-jinzhengu.mp4?v=${CLIP_VERSION}`,
}

export const defaultState = (): LiveState => ({
  live: false,
  action: 'idle',
  food: '',
  caption: '',
  seq: 0,
  at: 0,
  events: [],
})

export function loadState(): LiveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw) as LiveState
    return { ...defaultState(), ...parsed, events: parsed.events ?? [] }
  } catch {
    return defaultState()
  }
}

export function saveState(state: LiveState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  void fetch('/__ailive/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(state),
  }).catch(() => undefined)
}

let lastRev = 0

export async function pullState(): Promise<LiveState> {
  try {
    const res = await fetch('/__ailive/state', { cache: 'no-store' })
    if (res.status === 404) {
      const local = loadState()
      saveState(local)
      return local
    }
    if (!res.ok) return loadState()
    const payload = (await res.json()) as { rev?: number; state?: LiveState }
    if (!payload.state || (payload.rev ?? 0) < lastRev) return loadState()
    lastRev = payload.rev ?? lastRev
    const next = { ...defaultState(), ...payload.state, events: payload.state.events ?? [] }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    return next
  } catch {
    return loadState()
  }
}

export function pushEvent(state: LiveState, text: string): LiveState {
  const event = { id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, at: Date.now(), text }
  return { ...state, events: [event, ...state.events].slice(0, 30) }
}

export function matchFood(text: string): FoodName | undefined {
  if (text.includes('臭豆腐')) return '豆腐'
  return FOODS.find((item) => text.includes(item))
}

export function clipForAction(action: CatAction, food: string): string | undefined {
  if (action === 'eat') return clipForFood(food)
  if (action === 'wipe') return WIPE_CLIP
  if (action === 'thanks') return THANKS_CLIP
  return undefined
}

export function clipForFood(food: string): string | undefined {
  return FOOD_CLIPS[food as FoodName]
}
