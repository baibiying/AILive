/**
 * 本地演示伴奏：柔和钢琴垫乐循环，不是官方曲库原曲，也不是人声演唱。
 */

let ctx: AudioContext | null = null
let master: GainNode | null = null
let timer: number | null = null
let playing = false

function ensureCtx() {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0.16
    master.connect(ctx.destination)
  }
  return { ctx, master: master! }
}

function tone(
  audio: AudioContext,
  dest: AudioNode,
  freq: number,
  start: number,
  dur: number,
  gain: number,
) {
  const osc = audio.createOscillator()
  const osc2 = audio.createOscillator()
  const g = audio.createGain()
  const filter = audio.createBiquadFilter()
  osc.type = 'sine'
  osc2.type = 'triangle'
  osc.frequency.value = freq
  osc2.frequency.value = freq * 2
  filter.type = 'lowpass'
  filter.frequency.value = 1800
  g.gain.setValueAtTime(0.0001, start)
  g.gain.exponentialRampToValueAtTime(gain, start + 0.04)
  g.gain.exponentialRampToValueAtTime(gain * 0.45, start + dur * 0.55)
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  osc.connect(filter)
  osc2.connect(filter)
  filter.connect(g)
  g.connect(dest)
  osc.start(start)
  osc2.start(start)
  osc.stop(start + dur + 0.05)
  osc2.stop(start + dur + 0.05)
}

const MELODY = [392, 440, 494, 440, 392, 330, 349, 392]
const BASS = [196, 196, 175, 165]

function schedulePhrase(audio: AudioContext, dest: AudioNode, t0: number) {
  MELODY.forEach((f, i) => {
    tone(audio, dest, f, t0 + i * 0.42, 0.5, 0.11)
  })
  BASS.forEach((f, i) => {
    tone(audio, dest, f, t0 + i * 0.84, 0.78, 0.08)
  })
}

export async function startDemoAccompaniment() {
  const { ctx: audio, master: dest } = ensureCtx()
  if (audio.state === 'suspended') await audio.resume()
  dest.gain.setValueAtTime(0.16, audio.currentTime)
  if (playing) return
  playing = true

  const loop = () => {
    if (!playing || !ctx || !master) return
    schedulePhrase(ctx, master, ctx.currentTime + 0.04)
    timer = window.setTimeout(loop, 3360)
  }
  loop()
}

export function stopDemoAccompaniment() {
  playing = false
  if (timer != null) {
    window.clearTimeout(timer)
    timer = null
  }
  if (master && ctx) {
    const now = ctx.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setValueAtTime(master.gain.value, now)
    master.gain.linearRampToValueAtTime(0.0001, now + 0.2)
    window.setTimeout(() => {
      if (master && ctx && !playing) {
        master.gain.setValueAtTime(0.16, ctx.currentTime)
      }
    }, 240)
  }
}

export function isDemoAccompanimentPlaying() {
  return playing
}
