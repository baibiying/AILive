import { useStore } from '@/store'
import type { ScreenId } from '@/types'

const STEPS: { id: ScreenId; label: string }[] = [
  { id: 'persona', label: 'A 人设' },
  { id: 'pool', label: 'B 歌池' },
  { id: 'prep', label: 'C 预生成' },
  { id: 'checklist', label: 'D 检查' },
  { id: 'live', label: 'E 直播中' },
  { id: 'record', label: 'F 记录' },
]

const ORDER: ScreenId[] = STEPS.map((s) => s.id)

export function TopBar() {
  const { state, setScreen } = useStore()
  const cur = ORDER.indexOf(state.screen)

  return (
    <header className="topbar">
      <div className="brand">
        歌生 <span>Live</span>
      </div>
      <nav className="steps" aria-label="流程">
        {STEPS.map((s, i) => {
          const cls =
            s.id === state.screen ? 'step active' : i < cur ? 'step done' : 'step'
          return (
            <button
              key={s.id}
              type="button"
              className={cls}
              onClick={() => setScreen(s.id)}
            >
              {s.label}
            </button>
          )
        })}
      </nav>
    </header>
  )
}
