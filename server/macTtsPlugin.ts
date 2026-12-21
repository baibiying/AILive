import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'

const here = path.dirname(fileURLToPath(import.meta.url))
const swiftSrc = path.join(here, 'macSpeak.swift')
const swiftBin = path.join(here, '.macSpeak')

function run(cmd: string, args: string[]) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(cmd, args)
    let err = ''
    child.stderr.on('data', (d) => {
      err += String(d)
    })
    child.on('close', (code) => {
      if (code === 0) resolve()
      else reject(new Error(err || `${cmd} exited ${code}`))
    })
  })
}

async function ensureSpeaker() {
  const srcStat = fs.statSync(swiftSrc)
  const binOk =
    fs.existsSync(swiftBin) && fs.statSync(swiftBin).mtimeMs >= srcStat.mtimeMs
  if (!binOk) {
    await run('swiftc', ['-O', '-o', swiftBin, swiftSrc])
  }
}

function fallbackVoice(voiceId?: string) {
  if (voiceId === 'voice-soft-c') return 'Meijia'
  return 'Tingting'
}

function edgeVoice(voiceId?: string) {
  if (voiceId === 'voice-warm-b') {
    return { voice: 'zh-CN-XiaoxiaoNeural', rate: '-10%', pitch: '+2Hz' }
  }
  if (voiceId === 'voice-soft-c') {
    return { voice: 'zh-CN-XiaoyiNeural', rate: '-14%', pitch: '+3Hz' }
  }
  return { voice: 'zh-CN-XiaoyiNeural', rate: '-6%', pitch: '+8Hz' }
}

function edgeBin() {
  return path.join(here, '..', 'scripts', '.venv', 'bin', 'edge-tts')
}

async function speakNeural(text: string, voiceId: string | undefined, wav: string) {
  const bin = edgeBin()
  if (!fs.existsSync(bin)) throw new Error('edge-tts missing')
  const spec = edgeVoice(voiceId)
  const mp3 = wav.replace(/\.wav$/, '.mp3')
  await run(bin, [
    '--voice',
    spec.voice,
    `--rate=${spec.rate}`,
    `--pitch=${spec.pitch}`,
    '--text',
    text,
    '--write-media',
    mp3,
  ])
  await run('afconvert', ['-f', 'WAVE', '-d', 'LEI16', mp3, wav])
  fs.unlink(mp3, () => undefined)
}

export function macTtsPlugin(): Plugin {
  return {
    name: 'mac-tts',
    configureServer(server) {
      void ensureSpeaker().catch((e) => {
        server.config.logger.warn(
          `歌生口播编译失败，将回退到 say：${e instanceof Error ? e.message : e}`,
        )
      })
      server.middlewares.use('/api/tts', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end('POST only')
          return
        }
        const chunks: Buffer[] = []
        req.on('data', (c) => chunks.push(Buffer.from(c)))
        req.on('end', () => {
          void (async () => {
            const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
            const wav = path.join(os.tmpdir(), `gesheng-${id}.wav`)
            const aiff = path.join(os.tmpdir(), `gesheng-${id}.aiff`)
            try {
              const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as {
                text?: string
                voiceId?: string
              }
              const text = (body.text || '').trim().slice(0, 240)
              if (!text) {
                res.statusCode = 400
                res.end('empty text')
                return
              }
              try {
                await speakNeural(text, body.voiceId || 'voice-clear-a', wav)
              } catch {
                try {
                  await ensureSpeaker()
                  await run(swiftBin, [text, body.voiceId || 'voice-clear-a', wav])
                } catch {
                  await run('say', [
                    '-v',
                    fallbackVoice(body.voiceId),
                    '-r',
                    '188',
                    '-o',
                    aiff,
                    text,
                  ])
                  await run('afconvert', ['-f', 'WAVE', '-d', 'LEI16', aiff, wav])
                }
              }
              const wavBuf = fs.readFileSync(wav)
              res.statusCode = 200
              res.setHeader('Content-Type', 'audio/wav')
              res.end(wavBuf)
            } catch (e) {
              res.statusCode = 500
              res.end(e instanceof Error ? e.message : 'tts failed')
            } finally {
              fs.unlink(aiff, () => undefined)
              fs.unlink(wav, () => undefined)
              fs.unlink(wav.replace(/\.wav$/, '.mp3'), () => undefined)
            }
          })()
        })
      })
    },
  }
}
