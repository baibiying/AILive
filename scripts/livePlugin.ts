import { spawn, spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { defaultState, type LiveState } from '../src/liveState.ts'

const STAGE_BIN = fileURLToPath(new URL('./CatHotpotStage.app/Contents/MacOS/stage-window', import.meta.url))
const STAGE_PLIST = fileURLToPath(new URL('./CatHotpotStage.app/Contents/Info.plist', import.meta.url))
const STAGE_SRC = fileURLToPath(new URL('./stageWindow.swift', import.meta.url))
const STAGE_INFO = fileURLToPath(new URL('./CatHotpotStage-Info.plist', import.meta.url))
const LEGACY_BIN = fileURLToPath(new URL('./stage-window', import.meta.url))

let rev = 0
let state: LiveState | null = null
let stagePid = 0

function readBody(req: IncomingMessage) {
  return new Promise<string>((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)))
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

function findStagePid() {
  for (const marker of [STAGE_BIN, LEGACY_BIN, 'CatHotpotStage.app/Contents/MacOS/stage-window']) {
    const found = spawnSync('pgrep', ['-f', marker], { encoding: 'utf8' })
    const pid = Number(found.stdout.trim().split('\n')[0])
    if (Number.isInteger(pid) && pid > 0) return pid
  }
  return 0
}

function stageAlive() {
  stagePid = findStagePid()
  return stagePid > 0
}

function newer(source: string, target: string) {
  return !existsSync(target) || statSync(source).mtimeMs > statSync(target).mtimeMs
}

function ensureStageBinary() {
  mkdirSync(fileURLToPath(new URL('./CatHotpotStage.app/Contents/MacOS', import.meta.url)), { recursive: true })
  if (newer(STAGE_INFO, STAGE_PLIST)) copyFileSync(STAGE_INFO, STAGE_PLIST)
  if (!newer(STAGE_SRC, STAGE_BIN) && existsSync(STAGE_PLIST)) return
  const built = spawnSync('swiftc', ['-O', '-o', STAGE_BIN, STAGE_SRC, '-framework', 'Cocoa', '-framework', 'WebKit'], {
    encoding: 'utf8',
  })
  if (built.status !== 0) {
    throw new Error(built.stderr || 'stage window build failed')
  }
}

function openStageWindow() {
  if (stageAlive()) return { ok: true, reused: true }
  ensureStageBinary()
  const child = spawn(STAGE_BIN, [], { detached: true, stdio: 'ignore' })
  child.unref()
  stagePid = child.pid ?? 0
  return { ok: true, reused: false, pid: stagePid }
}

function closeStageWindow() {
  const pid = findStagePid()
  if (!pid) {
    stagePid = 0
    return { ok: true, closed: false }
  }
  try {
    process.kill(pid, 'SIGTERM')
  } catch {
    // The window may already have exited.
  }
  stagePid = 0
  return { ok: true, closed: true }
}

export function livePlugin(): Plugin {
  return {
    name: 'ailive-live',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0]
        if (url === '/__ailive/state' && req.method === 'GET') {
          if (!state) {
            send(res, 404, { error: 'empty' })
            return
          }
          send(res, 200, { rev, state })
          return
        }
        if (url === '/__ailive/state' && req.method === 'PUT') {
          try {
            const parsed = JSON.parse(await readBody(req)) as LiveState
            state = { ...defaultState(), ...parsed, events: parsed.events ?? [] }
            rev += 1
            send(res, 200, { rev, state })
          } catch {
            send(res, 400, { error: 'bad state' })
          }
          return
        }
        if (url === '/__ailive/open-stage' && req.method === 'POST') {
          try {
            send(res, 200, openStageWindow())
          } catch (error) {
            send(res, 500, { error: error instanceof Error ? error.message : 'open failed' })
          }
          return
        }
        if (url === '/__ailive/close-stage' && req.method === 'POST') {
          try {
            send(res, 200, closeStageWindow())
          } catch (error) {
            send(res, 500, { error: error instanceof Error ? error.message : 'close failed' })
          }
          return
        }
        next()
      })
    },
  }
}
