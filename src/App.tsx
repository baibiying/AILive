import { TopBar } from '@/components/TopBar'
import { ChecklistScreen } from '@/screens/ChecklistScreen'
import { LiveScreen } from '@/screens/LiveScreen'
import { PersonaScreen } from '@/screens/PersonaScreen'
import { PoolScreen } from '@/screens/PoolScreen'
import { PrepScreen } from '@/screens/PrepScreen'
import { RecordScreen } from '@/screens/RecordScreen'
import { useStore } from '@/store'

export default function App() {
  const { state } = useStore()

  return (
    <div className="app-shell">
      <TopBar />
      <main className="main">
        {state.screen === 'persona' && <PersonaScreen />}
        {state.screen === 'pool' && <PoolScreen />}
        {state.screen === 'prep' && <PrepScreen />}
        {state.screen === 'checklist' && <ChecklistScreen />}
        {state.screen === 'live' && <LiveScreen />}
        {state.screen === 'record' && <RecordScreen />}
      </main>
    </div>
  )
}
