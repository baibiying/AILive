import { playSpeechWav, startSpeechMouthPulse, stopSpeechPlayback } from '@/lib/avatarAudio'

function pickVoice(voiceId?: string): SpeechSynthesisVoice | null {
  if (!('speechSynthesis' in window)) return null
  const voices = window.speechSynthesis.getVoices()
  const zh = voices.filter(
    (v) =>
      v.lang.toLowerCase().startsWith('zh') ||
      /chinese|tingting|meijia|sinji|ting-ting/i.test(v.name),
  )
  if (zh.length === 0) return voices[0] ?? null
  if (voiceId === 'voice-warm-b') {
    return zh.find((v) => /ting|xiaoxiao/i.test(v.name)) ?? zh[0]
  }
  return (
    zh.find((v) => /yu-?shu|yushu|ting|xiaoyi/i.test(v.name)) ??
    zh[0]
  )
}

function speakFallback(text: string, voiceId?: string) {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const utter = new SpeechSynthesisUtterance(text.trim())
  utter.lang = 'zh-CN'
  utter.rate = 0.96
  const voice = pickVoice(voiceId)
  if (voice) utter.voice = voice
  window.speechSynthesis.speak(utter)
  startSpeechMouthPulse(Math.min(8000, Math.max(1600, text.length * 180)))
}

export async function speakText(text: string, voiceId?: string) {
  if (!text.trim() || typeof window === 'undefined') return
  stopSpeaking()
  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text.trim(), voiceId }),
    })
    if (!res.ok) throw new Error('tts http')
    const wav = await res.arrayBuffer()
    await playSpeechWav(wav)
  } catch {
    speakFallback(text, voiceId)
  }
}

export function stopSpeaking() {
  if (typeof window === 'undefined') return
  stopSpeechPlayback()
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}
