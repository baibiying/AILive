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

export const FOODS = ['生菜', '粉条', '大虾', '牛肉卷', '臭豆腐', '榴莲', '鱼'] as const

export type FoodName = (typeof FOODS)[number]

const CLIP_VERSION = 'kling-v3'

export const CLIP_RATE = 0.6
export const IDLE_REPEATS = 3
export const IDLE_CLIPS = [
  `/cat/clips/wait-look.mp4?v=${CLIP_VERSION}`,
  `/cat/clips/wait-paws.mp4?v=${CLIP_VERSION}`,
  `/cat/clips/wait-cry.mp4?v=${CLIP_VERSION}`,
] as const
export const WAIT_CLIP = IDLE_CLIPS[0]

export const EAT_HOLD_MS = 45_000

export const FOOD_CLIPS: Record<FoodName, string> = {
  生菜: `/cat/clips/eat-shengcai.mp4?v=${CLIP_VERSION}`,
  粉条: `/cat/clips/eat-fentiao.mp4?v=${CLIP_VERSION}`,
  大虾: `/cat/clips/eat-daxia.mp4?v=${CLIP_VERSION}`,
  牛肉卷: `/cat/clips/eat-niurou.mp4?v=${CLIP_VERSION}`,
  臭豆腐: `/cat/clips/eat-choudoufu.mp4?v=${CLIP_VERSION}`,
  榴莲: `/cat/clips/eat-liulian.mp4?v=${CLIP_VERSION}`,
  鱼: `/cat/clips/eat-dajiyu.mp4?v=${CLIP_VERSION}`,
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
}

export function pushEvent(state: LiveState, text: string): LiveState {
  const event = { id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, at: Date.now(), text }
  return { ...state, events: [event, ...state.events].slice(0, 30) }
}

export function matchFood(text: string): FoodName | undefined {
  if (text.includes('大鲫鱼') || text.includes('鲫鱼')) return '鱼'
  return FOODS.find((item) => text.includes(item))
}

export function clipForFood(food: string): string | undefined {
  return FOOD_CLIPS[food as FoodName]
}
