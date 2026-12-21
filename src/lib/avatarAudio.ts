/**
 * AI 分身舞台音频：
 * - 演唱：有试唱成片时播放预生成歌声；其余模拟曲仍用演示哼鸣
 * - 口播：甜妹晓伊 / 温柔晓晓，口型跟音频电平走
 */

import { catalogById, vocalUrlFor } from '@/data/catalog'

let ctx: AudioContext | null = null
let master: GainNode | null = null
let analyser: AnalyserNode | null = null
let timer: number | null = null
let playingVocal = false
let playingSpeech = false
let speakingPulse = false
let speakTimer: number | null = null
let speechSource: AudioBufferSourceNode | null = null
let speechGain: GainNode | null = null
let vocalSource: AudioBufferSourceNode | null = null
let accompSource: AudioBufferSourceNode | null = null
let vocalGain: GainNode | null = null
let accompGain: GainNode | null = null
let vocalGen = 0
const timeData = new Uint8Array(256)

function hashId(id: string) {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return h
}

function ensure() {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    speechGain = ctx.createGain()
    vocalGain = ctx.createGain()
    accompGain = ctx.createGain()
    analyser = ctx.createAnalyser()
    analyser.fftSize = 512
    master.gain.value = 0.28
    speechGain.gain.value = 0.92
    vocalGain.gain.value = 0.95
    accompGain.gain.value = 0.38
    master.connect(analyser)
    vocalGain.connect(analyser)
    speechGain.connect(analyser)
    analyser.connect(ctx.destination)
    accompGain.connect(ctx.destination)
  }
  return { ctx, master: master!, analyser: analyser! }
}

function voiceTone(
  audio: AudioContext,
  dest: AudioNode,
  freq: number,
  start: number,
  dur: number,
  gain: number,
) {
  const osc = audio.createOscillator()
  const osc2 = audio.createOscillator()
  const formant = audio.createBiquadFilter()
  const g = audio.createGain()
  osc.type = 'triangle'
  osc2.type = 'sine'
  osc.frequency.value = freq
  osc2.frequency.value = freq * 2.01
  const vibrato = audio.createOscillator()
  const vibratoGain = audio.createGain()
  vibrato.frequency.value = 5.2
  vibratoGain.gain.value = freq * 0.012
  vibrato.connect(vibratoGain)
  vibratoGain.connect(osc.frequency)
  vibrato.start(start)
  vibrato.stop(start + dur + 0.04)
  formant.type = 'bandpass'
  formant.frequency.value = 920 + (freq % 160)
  formant.Q.value = 5
  g.gain.setValueAtTime(0.0001, start)
  g.gain.exponentialRampToValueAtTime(gain, start + 0.05)
  g.gain.exponentialRampToValueAtTime(gain * 0.5, start + dur * 0.6)
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  osc.connect(formant)
  osc2.connect(formant)
  formant.connect(g)
  g.connect(dest)
  osc.start(start)
  osc2.start(start)
  osc.stop(start + dur + 0.04)
  osc2.stop(start + dur + 0.04)
}

function pad(
  audio: AudioContext,
  dest: AudioNode,
  freq: number,
  start: number,
  dur: number,
) {
  const osc = audio.createOscillator()
  const g = audio.createGain()
  osc.type = 'sine'
  osc.frequency.value = freq
  g.gain.setValueAtTime(0.0001, start)
  g.gain.exponentialRampToValueAtTime(0.05, start + 0.08)
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  osc.connect(g)
  g.connect(dest)
  osc.start(start)
  osc.stop(start + dur + 0.04)
}

function schedulePhrase(
  audio: AudioContext,
  dest: AudioNode,
  songId: string,
  t0: number,
) {
  const seed = hashId(songId)
  const scale = [262, 294, 330, 349, 392, 440, 494]
  for (let i = 0; i < 8; i++) {
    const note = scale[(seed + i * 3) % scale.length] * 1.5
    const start = t0 + i * 0.38
    voiceTone(audio, dest, note, start, 0.34, 0.11)
    if (i % 2 === 0) pad(audio, dest, note / 2, start, 0.7)
  }
}

function haltVocalNodes() {
  playingVocal = false
  if (timer != null) {
    window.clearTimeout(timer)
    timer = null
  }
  if (vocalSource) {
    try {
      vocalSource.stop()
    } catch {
      /* already stopped */
    }
    vocalSource = null
  }
  if (accompSource) {
    try {
      accompSource.stop()
    } catch {
      /* already stopped */
    }
    accompSource = null
  }
}

async function decodeUrl(audio: AudioContext, url: string) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`missing ${url}`)
  const raw = await res.arrayBuffer()
  return audio.decodeAudioData(raw.slice(0))
}

function startDemoHum(songId: string) {
  const { ctx: audio, master: dest } = ensure()
  dest.gain.setValueAtTime(0.28, audio.currentTime)
  playingVocal = true
  const loop = () => {
    if (!playingVocal || !ctx || !master) return
    schedulePhrase(ctx, master, songId, ctx.currentTime + 0.03)
    timer = window.setTimeout(loop, 3040)
  }
  loop()
}

export async function startPregenVocal(songId: string, voiceId?: string) {
  const gen = ++vocalGen
  const { ctx: audio, master: dest } = ensure()
  if (audio.state === 'suspended') await audio.resume()
  haltVocalNodes()
  playingVocal = true

  const song = catalogById(songId)
  const vocalUrl = song ? vocalUrlFor(song, voiceId) : undefined
  if (song && (vocalUrl || song.accompUrl)) {
    dest.gain.setValueAtTime(0.0001, audio.currentTime)
    try {
      const vocalBuf = vocalUrl ? await decodeUrl(audio, vocalUrl) : null
      const accompBuf = song.accompUrl ? await decodeUrl(audio, song.accompUrl) : null
      if (gen !== vocalGen || !playingVocal) return
      const startAt = audio.currentTime + 0.03
      if (vocalBuf && vocalGain) {
        const src = audio.createBufferSource()
        src.buffer = vocalBuf
        src.connect(vocalGain)
        vocalSource = src
        src.onended = () => {
          if (vocalSource === src) {
            vocalSource = null
            if (!accompSource) playingVocal = false
          }
        }
        src.start(startAt)
      }
      if (accompBuf && accompGain) {
        const src = audio.createBufferSource()
        src.buffer = accompBuf
        src.connect(accompGain)
        accompSource = src
        src.onended = () => {
          if (accompSource === src) {
            accompSource = null
            if (!vocalSource) playingVocal = false
          }
        }
        src.start(startAt)
      }
      return
    } catch (err) {
      console.warn('试唱成片播放失败，改用演示哼鸣', err)
      if (gen !== vocalGen) return
    }
  }

  if (gen !== vocalGen) return
  startDemoHum(songId)
}

export function stopPregenVocal(resetGain = true) {
  vocalGen += 1
  haltVocalNodes()
  if (resetGain && master && ctx) {
    const now = ctx.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setValueAtTime(0.0001, now)
    window.setTimeout(() => {
      if (master && ctx && !playingVocal) master.gain.setValueAtTime(0.28, ctx.currentTime)
    }, 180)
  }
}

export async function playSpeechWav(wav: ArrayBuffer) {
  const { ctx: audio } = ensure()
  if (audio.state === 'suspended') await audio.resume()
  stopSpeechPlayback()
  const buffer = await audio.decodeAudioData(wav.slice(0))
  const src = audio.createBufferSource()
  src.buffer = buffer
  src.connect(speechGain!)
  speechSource = src
  playingSpeech = true
  await new Promise<void>((resolve) => {
    src.onended = () => {
      playingSpeech = false
      speechSource = null
      resolve()
    }
    src.start()
  })
}

export function stopSpeechPlayback() {
  playingSpeech = false
  if (speechSource) {
    try {
      speechSource.stop()
    } catch {
      /* already stopped */
    }
    speechSource = null
  }
}

export function startSpeechMouthPulse(durationMs: number) {
  speakingPulse = true
  if (speakTimer != null) window.clearTimeout(speakTimer)
  speakTimer = window.setTimeout(() => {
    speakingPulse = false
    speakTimer = null
  }, durationMs)
}

export function stopSpeechMouthPulse() {
  speakingPulse = false
  if (speakTimer != null) {
    window.clearTimeout(speakTimer)
    speakTimer = null
  }
}

export function readMouthOpen(): number {
  if ((playingSpeech || playingVocal) && analyser) {
    analyser.getByteTimeDomainData(timeData)
    let sum = 0
    for (let i = 0; i < timeData.length; i++) {
      const v = (timeData[i] - 128) / 128
      sum += v * v
    }
    const rms = Math.sqrt(sum / timeData.length)
    return Math.min(1, 0.08 + rms * (playingSpeech ? 9.5 : 8.2))
  }
  if (speakingPulse) {
    return 0.35 + Math.abs(Math.sin(performance.now() / 90)) * 0.55
  }
  return 0
}

export function isAvatarAudioActive() {
  return playingVocal || speakingPulse || playingSpeech
}
