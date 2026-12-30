import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { GiftIcon } from './GiftIcon'
import {
  CLIP_RATE,
  EAT_HOLD_MS,
  FOOD_CLIPS,
  IDLE_CLIPS,
  IDLE_REPEATS,
  REACTION_HOLD_MS,
  GIFT_MENU,
  THANKS_CLIP,
  WIPE_CLIP,
  clipForAction,
  loadState,
  pullState,
  saveState,
  type LiveState,
} from './liveState'

function applyRate(video: HTMLVideoElement) {
  video.defaultPlaybackRate = CLIP_RATE
  video.playbackRate = CLIP_RATE
  video.preservesPitch = true
}

function applySound(video: HTMLVideoElement, audible: boolean) {
  video.muted = !audible
  video.volume = 1
}

function prepareVideo(video: HTMLVideoElement) {
  video.playsInline = true
  video.setAttribute('playsinline', 'true')
  video.setAttribute('webkit-playsinline', 'true')
  video.preload = 'auto'
}

function sameStage(a: LiveState, b: LiveState) {
  return a.seq === b.seq && a.live === b.live && a.action === b.action && a.food === b.food && a.caption === b.caption && a.at === b.at
}

export function StagePage() {
  const videoARef = useRef<HTMLVideoElement>(null)
  const videoBRef = useRef<HTMLVideoElement>(null)
  const activeIndexRef = useRef(0)
  const soundOnRef = useRef(false)
  const [state, setState] = useState<LiveState>(() => loadState())
  const [needSound, setNeedSound] = useState(true)
  const clean = new URLSearchParams(window.location.search).has('clean')
  const standalone = window.matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone))

  useEffect(() => {
    document.title = '猫火锅舞台'
  }, [])
  const actionSrc = clipForAction(state.action, state.food)
  const loopAction = state.action === 'eat'

  async function enableSound() {
    soundOnRef.current = true
    const videos = [videoARef.current, videoBRef.current]
    const active = videos[activeIndexRef.current]
    videos.forEach((video, index) => {
      if (!video) return
      applySound(video, index === activeIndexRef.current)
    })
    if (active) {
      applyRate(active)
      try {
        await active.play()
      } catch {
        soundOnRef.current = false
        applySound(active, false)
        setNeedSound(true)
        return
      }
    }
    setNeedSound(false)
  }

  useEffect(() => {
    const refresh = () => {
      void pullState().then((next) => {
        setState((prev) => (sameStage(prev, next) ? prev : next))
      })
    }
    const timer = window.setInterval(refresh, 200)
    window.addEventListener('storage', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  useEffect(() => {
    ;[...IDLE_CLIPS, ...Object.values(FOOD_CLIPS), WIPE_CLIP, THANKS_CLIP].forEach((src) => {
      void fetch(src)
    })
  }, [])

  useLayoutEffect(() => {
    const videos = [videoARef.current, videoBRef.current]
    videos.forEach((video, index) => {
      if (video) video.dataset.active = index === activeIndexRef.current ? '1' : '0'
    })
  })

  useEffect(() => {
    const videos = [videoARef.current, videoBRef.current]
    if (!videos[0] || !videos[1]) return

    let cancelled = false
    let activeIndex = 0
    let clipIndex = 0
    let plays = 0
    let advancing = false
    let playToken = 0
    let lastTime = -1
    let stuckSince = 0
    const actionSrcNow = actionSrc
    const loopActionNow = loopAction
    const cleanups: Array<() => void> = []

    const active = () => videos[activeIndex]!
    const standby = () => videos[1 - activeIndex]!

    const show = (index: number) => {
      activeIndex = index
      activeIndexRef.current = index
      videos.forEach((video, slot) => {
        video!.dataset.active = slot === index ? '1' : '0'
      })
    }

    const primed = (video: HTMLVideoElement, src: string) =>
      video.dataset.clip === src && video.dataset.ready === '1'

    const prime = (video: HTMLVideoElement, src: string, onReady?: () => void) => {
      prepareVideo(video)
      applySound(video, false)
      video.loop = false
      applyRate(video)

      let marked = false
      const markReady = () => {
        if (cancelled || marked || video.dataset.clip !== src) return
        marked = true
        const finish = () => {
          if (cancelled || video.dataset.clip !== src) return
          if (!onReady) video.pause()
          video.dataset.ready = '1'
          onReady?.()
        }
        if (video.currentTime > 0.02) {
          let settled = false
          const onSeeked = () => {
            if (settled) return
            settled = true
            video.removeEventListener('seeked', onSeeked)
            finish()
          }
          video.addEventListener('seeked', onSeeked)
          cleanups.push(() => video.removeEventListener('seeked', onSeeked))
          try {
            video.currentTime = 0
          } catch {
            onSeeked()
            return
          }
          const timer = window.setTimeout(onSeeked, 280)
          cleanups.push(() => window.clearTimeout(timer))
          return
        }
        finish()
      }

      if (video.dataset.clip === src && video.readyState >= 1) {
        video.dataset.ready = '0'
        markReady()
        return
      }

      video.dataset.ready = '0'
      if (video.dataset.clip !== src) {
        video.pause()
        video.src = src
        video.dataset.clip = src
        video.load()
      }
      const onLoaded = () => markReady()
      video.addEventListener('loadedmetadata', onLoaded, { once: true })
      video.addEventListener('loadeddata', onLoaded, { once: true })
      video.addEventListener('canplay', onLoaded, { once: true })
      cleanups.push(() => {
        video.removeEventListener('loadedmetadata', onLoaded)
        video.removeEventListener('loadeddata', onLoaded)
        video.removeEventListener('canplay', onLoaded)
      })
      if (video.readyState >= 1) markReady()
      else if (onReady) void video.play().catch(() => undefined)
    }

    const followingIdleSrc = () => {
      if (plays + 1 < IDLE_REPEATS) return IDLE_CLIPS[clipIndex]
      return IDLE_CLIPS[(clipIndex + 1) % IDLE_CLIPS.length]
    }

    const startActive = (src: string) => {
      const video = active()
      const token = ++playToken
      prime(video, src, () => {
        if (cancelled || token !== playToken || active() !== video) return
        applyRate(video)
        applySound(video, soundOnRef.current)
        void video.play().then(() => {
          applyRate(video)
          applySound(video, soundOnRef.current)
        }).catch(() => {
          applySound(video, false)
          void video.play().catch(() => undefined)
          if (!cancelled) setNeedSound(true)
        })
      })
    }

    const advance = () => {
      if (cancelled || advancing) return
      const current = active()
      if (!current.duration) return
      if (!current.ended && current.currentTime < current.duration - 0.04) return

      if (actionSrcNow && !loopActionNow) {
        advancing = true
        void pullState()
          .then((latest) => {
            if (cancelled || latest.seq !== state.seq || latest.action === 'idle') {
              advancing = false
              return
            }
            const next = { ...latest, action: 'idle' as const, food: '', caption: '' }
            saveState(next)
            setState(next)
          })
          .catch(() => {
            advancing = false
          })
        return
      }

      const nextSrc = actionSrcNow ? actionSrcNow : plays + 1 < IDLE_REPEATS ? IDLE_CLIPS[clipIndex] : IDLE_CLIPS[(clipIndex + 1) % IDLE_CLIPS.length]
      const next = standby()
      if (!primed(next, nextSrc)) {
        prime(next, nextSrc)
        void next.play().then(() => next.pause()).catch(() => undefined)
        return
      }

      advancing = true
      if (!actionSrcNow) {
        plays += 1
        if (plays >= IDLE_REPEATS) {
          plays = 0
          clipIndex = (clipIndex + 1) % IDLE_CLIPS.length
        }
      }

      const prev = current
      playToken += 1
      applyRate(next)
      applySound(prev, false)
      applySound(next, soundOnRef.current)
      show(1 - activeIndex)
      void next.play().then(() => {
        applyRate(next)
        applySound(next, soundOnRef.current)
      }).catch(() => {
        applySound(next, false)
        void next.play().catch(() => undefined)
        if (!cancelled) setNeedSound(true)
      })
      prev.pause()
      prime(prev, actionSrcNow ?? followingIdleSrc())
      advancing = false
    }

    const onEnded = (event: Event) => {
      if (event.target === active()) advance()
    }
    videos.forEach((video) => {
      video!.addEventListener('ended', onEnded)
      cleanups.push(() => video!.removeEventListener('ended', onEnded))
    })

    const watch = window.setInterval(() => {
      if (cancelled || advancing) return
      const video = active()
      applyRate(video)
      applySound(video, soundOnRef.current)
      if (video.ended || (video.duration > 0 && video.currentTime >= video.duration - 0.04)) {
        advance()
        return
      }
      if (video.paused && video.dataset.clip) {
        if (video.readyState >= 1) video.dataset.ready = '1'
        void video.play().catch(() => undefined)
      }
      if (!video.paused && video.currentTime === lastTime && video.currentTime < 0.05) {
        if (!stuckSince) stuckSince = Date.now()
        else if (Date.now() - stuckSince > 700) {
          try {
            video.currentTime = Math.min(0.04, Math.max(0, (video.duration || 1) - 0.05))
          } catch {
            // iOS may ignore the seek until the decoder starts.
          }
          void video.play().catch(() => undefined)
          stuckSince = Date.now()
        }
      } else {
        stuckSince = 0
        lastTime = video.currentTime
      }
    }, 120)

    show(0)
    if (actionSrcNow) {
      startActive(actionSrcNow)
      prime(standby(), loopActionNow ? actionSrcNow : IDLE_CLIPS[0])
    } else {
      clipIndex = 0
      plays = 0
      startActive(IDLE_CLIPS[0])
      prime(standby(), IDLE_CLIPS[0])
    }

    return () => {
      cancelled = true
      window.clearInterval(watch)
      cleanups.forEach((fn) => fn())
      videos.forEach((video) => video?.pause())
    }
  }, [actionSrc, loopAction, state.seq])

  useEffect(() => {
    if (!actionSrc || state.at === 0) return
    const holdMs = loopAction ? EAT_HOLD_MS : REACTION_HOLD_MS
    const remain = Math.max(0, holdMs - (Date.now() - state.at))
    const timer = window.setTimeout(() => {
      void pullState().then((current) => {
        if (current.seq !== state.seq || current.action === 'idle') return
        const next = { ...current, action: 'idle' as const, food: '', caption: '' }
        saveState(next)
        setState(next)
      })
    }, remain)
    return () => window.clearTimeout(timer)
  }, [actionSrc, loopAction, state.at, state.seq])

  return (
    <div className={`stage-shell${clean ? ' stage-clean' : ''}`}>
      {!clean && (
        <header className="stage-top">
          <strong>猫火锅 · 观众舞台</strong>
          <a href="/">打开控制台</a>
        </header>
      )}
      <div className="phone">
        <div className="scene">
          <video ref={videoARef} className="stage-video" muted playsInline autoPlay preload="auto" data-active="1" />
          <video ref={videoBRef} className="stage-video" muted playsInline preload="auto" data-active="0" />
          <div className="badge">虚拟形象</div>
          <aside className="gift-menu" aria-label="礼物菜单">
            <strong>礼物菜单</strong>
            <ul>
              {GIFT_MENU.map((item) => (
                <li key={item.gift}>
                  <GiftIcon name={item.gift} />
                  <span>{item.gift}</span>
                  <span>{item.effect}</span>
                </li>
              ))}
            </ul>
          </aside>
          {state.action !== 'idle' && state.caption ? <div className="caption">{state.caption}</div> : null}
          {!state.live && <div className="standby">待开播</div>}
          {needSound ? (
            <button type="button" className="sound-btn" onClick={() => void enableSound()}>
              点击开启声音
            </button>
          ) : null}
          {clean && !standalone ? (
            <div className="home-hint">开播前用 Safari 分享，选「添加到主屏幕」，再从主屏幕图标打开。这样直播里不会出现网址栏。</div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
