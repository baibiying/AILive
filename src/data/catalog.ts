import type { CatalogSong } from '@/types'

/** 模拟官方曲库。不可播项用于验证置灰逻辑；真实环境以抖音账号可用列表为准。 */
export const MOCK_CATALOG: CatalogSong[] = [
  {
    id: 't-molihua',
    title: '茉莉花',
    artist: '江苏民歌 · 试唱样例',
    playable: true,
    durationSec: 89,
    audioUrl: '/songs/molihua-pregen.wav',
    accompUrl: '/songs/molihua-accomp.wav',
    vocalUrl: '/songs/molihua-vocal-voice-clear-a.wav',
    vocalUrls: {
      'voice-clear-a': '/songs/molihua-vocal-voice-clear-a.wav',
      'voice-warm-b': '/songs/molihua-vocal-voice-warm-b.wav',
      'voice-soft-c': '/songs/molihua-vocal-voice-soft-c.wav',
    },
    lyrics: [
      { start: 7.059, end: 10.588, text: '好一朵茉莉花' },
      { start: 10.588, end: 14.118, text: '好一朵茉莉花' },
      { start: 14.118, end: 20.294, text: '满园花开香也香不过它' },
      { start: 20.294, end: 23.824, text: '我有心采一朵戴' },
      { start: 23.824, end: 27.794, text: '又怕看花的人儿骂' },
      { start: 27.794, end: 34.853, text: '间奏' },
      { start: 34.853, end: 38.382, text: '好一朵茉莉花' },
      { start: 38.382, end: 41.912, text: '好一朵茉莉花' },
      { start: 41.912, end: 48.088, text: '茉莉花开雪也白不过它' },
      { start: 48.088, end: 51.618, text: '我有心采一朵戴' },
      { start: 51.618, end: 55.588, text: '又怕旁人笑话' },
      { start: 55.588, end: 62.647, text: '间奏' },
      { start: 62.647, end: 66.176, text: '好一朵茉莉花' },
      { start: 66.176, end: 69.706, text: '好一朵茉莉花' },
      { start: 69.706, end: 75.882, text: '满园花开比也比不过它' },
      { start: 75.882, end: 79.412, text: '我有心采一朵戴' },
      { start: 79.412, end: 83.382, text: '又怕来年不发芽' },
    ],
  },
  { id: 'c01', title: '晴天', artist: '周杰伦', playable: true, durationSec: 269 },
  { id: 'c02', title: '告白气球', artist: '周杰伦', playable: true, durationSec: 215 },
  { id: 'c03', title: '小幸运', artist: '田馥甄', playable: true, durationSec: 235 },
  { id: 'c04', title: '后来', artist: '刘若英', playable: true, durationSec: 341 },
  { id: 'c05', title: '演员', artist: '薛之谦', playable: true, durationSec: 261 },
  { id: 'c06', title: '理想三旬', artist: '陈鸿宇', playable: true, durationSec: 252 },
  { id: 'c07', title: '成都', artist: '赵雷', playable: true, durationSec: 328 },
  { id: 'c08', title: '消愁', artist: '毛不易', playable: true, durationSec: 265 },
  { id: 'c09', title: '起风了', artist: '买辣椒也用券', playable: true, durationSec: 325 },
  { id: 'c10', title: '海阔天空', artist: 'Beyond', playable: true, durationSec: 326 },
  { id: 'c11', title: '光年之外', artist: 'G.E.M.邓紫棋', playable: true, durationSec: 235 },
  { id: 'c12', title: '平凡之路', artist: '朴树', playable: true, durationSec: 302 },
  { id: 'c13', title: '夜空中最亮的星', artist: '逃跑计划', playable: true, durationSec: 252 },
  { id: 'c14', title: '南山南', artist: '马頔', playable: true, durationSec: 323 },
  { id: 'c15', title: '同桌的你', artist: '老狼', playable: true, durationSec: 236 },
  { id: 'c16', title: '未授权样例曲', artist: '—', playable: false, durationSec: 180 },
  { id: 'c17', title: '曲库外占位', artist: '—', playable: false, durationSec: 200 },
]

export const APPEARANCE_OPTIONS = [
  { id: 'look-aurora-01', label: '极光 · 短发冷静' },
  { id: 'look-harbor-02', label: '港湾 · 长发柔声' },
  { id: 'look-lantern-03', label: '灯影 · 利落干练' },
]

export const VOICE_OPTIONS = [
  { id: 'voice-clear-a', label: '甜妹 · 晓伊', sampleNote: '网上现成的甜美女声，口播和试唱都用它' },
  { id: 'voice-warm-b', label: '温柔 · 晓晓', sampleNote: '更柔和的女声' },
  { id: 'voice-soft-c', label: '软声 · 晓伊', sampleNote: '同一甜妹声线，语速更慢' },
]

export function catalogById(id: string): CatalogSong | undefined {
  return MOCK_CATALOG.find((s) => s.id === id)
}

export function hasPregenAudio(song?: CatalogSong | null): boolean {
  return Boolean(song?.audioUrl || song?.vocalUrl || song?.accompUrl)
}

export function vocalUrlFor(song: CatalogSong, voiceId?: string): string | undefined {
  if (voiceId && song.vocalUrls?.[voiceId]) return song.vocalUrls[voiceId]
  return song.vocalUrl ?? song.audioUrl
}

export function currentLyric(song: CatalogSong | null | undefined, progressSec: number) {
  if (!song?.lyrics?.length) return null
  if (progressSec < song.lyrics[0].start) {
    return { current: '前奏', next: song.lyrics[0].text, index: -1 }
  }
  const index = song.lyrics.findIndex(
    (line) => progressSec >= line.start && progressSec < line.end,
  )
  if (index < 0) {
    const nextIdx = song.lyrics.findIndex((line) => progressSec < line.start)
    if (nextIdx >= 0) {
      return { current: '间奏', next: song.lyrics[nextIdx].text, index: -1 }
    }
    const last = song.lyrics[song.lyrics.length - 1]
    return { current: last.text, next: '', index: song.lyrics.length - 1 }
  }
  return {
    current: song.lyrics[index].text,
    next: song.lyrics[index + 1]?.text ?? '',
    index,
  }
}

export function songProgressMax(song: CatalogSong): number {
  return hasPregenAudio(song) ? song.durationSec : Math.min(song.durationSec, 30)
}
