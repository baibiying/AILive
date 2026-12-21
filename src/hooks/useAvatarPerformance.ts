import { useEffect, useState } from 'react'
import {
  readMouthOpen,
  startPregenVocal,
  stopPregenVocal,
  stopSpeechMouthPulse,
} from '@/lib/avatarAudio'
import { speakText, stopSpeaking } from '@/lib/speak'
import type { LivePhase } from '@/types'

export function useAvatarPerformance({
  enabled,
  phase,
  catalogId,
  lastSpoken,
  lastSpokenAt,
  voiceId,
}: {
  enabled: boolean
  phase: LivePhase
  catalogId: string | null
  lastSpoken: string
  lastSpokenAt: number | null
  voiceId?: string
}) {
  const [mouthOpen, setMouthOpen] = useState(0)

  useEffect(() => {
    if (!enabled) {
      stopPregenVocal()
      stopSpeechMouthPulse()
      return
    }
    if (phase === 'singing' && catalogId) {
      stopSpeaking()
      void startPregenVocal(catalogId, voiceId)
    } else {
      stopPregenVocal()
    }
    return () => stopPregenVocal()
  }, [enabled, phase, catalogId, voiceId])

  useEffect(() => {
    if (!enabled || !lastSpoken || !lastSpokenAt) return
    void speakText(lastSpoken, voiceId)
    return () => {
      stopSpeaking()
      stopSpeechMouthPulse()
    }
  }, [enabled, lastSpoken, lastSpokenAt, voiceId])

  useEffect(() => {
    let raf = 0
    const tick = () => {
      setMouthOpen(enabled ? readMouthOpen() : 0)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [enabled])

  return { mouthOpen }
}
