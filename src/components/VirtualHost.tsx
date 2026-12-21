import { useEffect, useState } from 'react'

type Look = {
  hair: string
  hairMid: string
  hairDark: string
  skin: string
  skinShadow: string
  blush: string
  iris: string
  lip: string
  outfit: string
  outfitDark: string
  accent: string
  longHair: boolean
}

const LOOKS: Record<string, Look> = {
  'look-aurora-01': {
    hair: '#7ddec0',
    hairMid: '#4fb394',
    hairDark: '#2a6d5c',
    skin: '#f6d3c4',
    skinShadow: '#e2b09e',
    blush: '#f0a090',
    iris: '#2f8f72',
    lip: '#d46b78',
    outfit: '#1b3330',
    outfitDark: '#10211e',
    accent: '#d7efe6',
    longHair: false,
  },
  'look-harbor-02': {
    hair: '#5a3b32',
    hairMid: '#3d2722',
    hairDark: '#241612',
    skin: '#f8d8c8',
    skinShadow: '#e4b5a4',
    blush: '#f0a898',
    iris: '#8a5a32',
    lip: '#d47880',
    outfit: '#f0e2d6',
    outfitDark: '#c9a898',
    accent: '#e8b7a6',
    longHair: true,
  },
  'look-lantern-03': {
    hair: '#efd27a',
    hairMid: '#c9a445',
    hairDark: '#8a7028',
    skin: '#f4d0bc',
    skinShadow: '#ddb09c',
    blush: '#e89a88',
    iris: '#b8862c',
    lip: '#c96a72',
    outfit: '#2a261c',
    outfitDark: '#16140f',
    accent: '#f0e2b0',
    longHair: false,
  },
}

export function VirtualHost({
  appearanceId,
  singing,
  speaking,
  mouthOpen = 0,
}: {
  appearanceId: string
  singing: boolean
  speaking: boolean
  mouthOpen?: number
}) {
  const look = LOOKS[appearanceId] ?? LOOKS['look-aurora-01']
  const uid = appearanceId.replace(/[^a-z0-9]/gi, '')
  const [blink, setBlink] = useState(false)

  useEffect(() => {
    let alive = true
    const loop = () => {
      if (!alive) return
      const wait = 2200 + Math.random() * 2800
      window.setTimeout(() => {
        if (!alive) return
        setBlink(true)
        window.setTimeout(() => {
          if (!alive) return
          setBlink(false)
          loop()
        }, 120)
      }, wait)
    }
    loop()
    return () => {
      alive = false
    }
  }, [])

  const open = Math.max(0, Math.min(1, mouthOpen))
  const mouthRy = 3 + open * 12

  return (
    <div
      className={`host host-idle${singing ? ' host-singing' : ''}${speaking ? ' host-speaking' : ''}${blink ? ' host-blink' : ''}`}
      aria-hidden
    >
      <svg viewBox="0 0 420 640" className="host-svg">
        <defs>
          <linearGradient id={`${uid}-hair`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={look.hair} />
            <stop offset="100%" stopColor={look.hairMid} />
          </linearGradient>
          <linearGradient id={`${uid}-skin`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={look.skin} />
            <stop offset="100%" stopColor={look.skinShadow} />
          </linearGradient>
          <linearGradient id={`${uid}-outfit`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={look.outfit} />
            <stop offset="100%" stopColor={look.outfitDark} />
          </linearGradient>
          <radialGradient id={`${uid}-iris`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.35" />
            <stop offset="45%" stopColor={look.iris} />
            <stop offset="100%" stopColor="#102018" />
          </radialGradient>
        </defs>

        {look.longHair && (
          <path
            d="M78 250 C48 360 70 520 118 610 L302 610 C352 520 372 360 342 250 C300 340 120 340 78 250Z"
            fill={look.hairDark}
          />
        )}

        <path
          d="M108 392 C130 348 290 348 312 392 L348 640 L72 640 Z"
          fill={`url(#${uid}-outfit)`}
        />
        <path d="M176 368 C190 404 230 404 244 368 L236 430 L184 430 Z" fill={`url(#${uid}-skin)`} />
        <path
          d="M168 392 C188 418 232 418 252 392"
          fill="none"
          stroke={look.accent}
          strokeWidth="3"
          opacity="0.7"
        />

        <ellipse cx="210" cy="248" rx="92" ry="108" fill={`url(#${uid}-skin)`} />

        <path
          d={
            look.longHair
              ? 'M96 250 C88 128 148 62 210 54 C280 62 338 132 328 258 C300 168 124 162 96 250Z'
              : 'M102 246 C96 132 150 70 210 64 C278 72 332 136 322 250 C292 156 132 150 102 246Z'
          }
          fill={`url(#${uid}-hair)`}
        />
        <path
          d="M118 214 C150 176 186 168 210 170 C240 168 276 180 304 214 C270 188 154 186 118 214Z"
          fill={look.hairDark}
          opacity="0.35"
        />
        {!look.longHair && (
          <>
            <path d="M108 230 C96 300 118 348 142 372 C128 300 126 250 128 220Z" fill={look.hairMid} />
            <path d="M312 230 C324 300 302 348 278 372 C292 300 294 250 292 220Z" fill={look.hairMid} />
          </>
        )}
        {look.longHair && (
          <>
            <path d="M96 250 C84 360 108 470 138 560 C118 450 112 330 118 248Z" fill={look.hair} />
            <path d="M324 250 C336 360 312 470 282 560 C302 450 308 330 302 248Z" fill={look.hair} />
          </>
        )}

        <path d="M86 268 C78 292 86 318 108 328 C96 300 96 278 102 258Z" fill={`url(#${uid}-skin)`} />
        <path d="M334 268 C342 292 334 318 312 328 C324 300 324 278 318 258Z" fill={`url(#${uid}-skin)`} />

        <g className="host-eyes">
          <ellipse cx="168" cy="258" rx="28" ry="32" fill="#fff" />
          <ellipse cx="252" cy="258" rx="28" ry="32" fill="#fff" />
          <ellipse cx="170" cy="262" rx="16" ry="20" fill={`url(#${uid}-iris)`} />
          <ellipse cx="254" cy="262" rx="16" ry="20" fill={`url(#${uid}-iris)`} />
          <circle cx="170" cy="264" r="7" fill="#101814" />
          <circle cx="254" cy="264" r="7" fill="#101814" />
          <circle cx="176" cy="256" r="4.5" fill="#fff" />
          <circle cx="260" cy="256" r="4.5" fill="#fff" />
          <circle cx="164" cy="270" r="2.2" fill="#fff" opacity="0.8" />
          <circle cx="248" cy="270" r="2.2" fill="#fff" opacity="0.8" />
        </g>
        <ellipse className="host-lid" cx="168" cy="258" rx="30" ry="34" fill={look.skin} />
        <ellipse className="host-lid" cx="252" cy="258" rx="30" ry="34" fill={look.skin} />

        <path d="M140 236 Q168 222 196 236" stroke={look.hairDark} strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M224 236 Q252 222 280 236" stroke={look.hairDark} strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M142 248 Q168 238 194 250" stroke="#1a1a1a" strokeWidth="2.4" fill="none" opacity="0.55" />
        <path d="M226 248 Q252 238 278 250" stroke="#1a1a1a" strokeWidth="2.4" fill="none" opacity="0.55" />

        <ellipse cx="146" cy="292" rx="16" ry="9" fill={look.blush} opacity="0.4" />
        <ellipse cx="274" cy="292" rx="16" ry="9" fill={look.blush} opacity="0.4" />

        <path d="M210 268 L204 292 L216 292" stroke={look.skinShadow} strokeWidth="2.2" fill="none" strokeLinecap="round" />

        {open > 0.08 ? (
          <>
            <ellipse className="host-mouth open" cx="210" cy="322" rx={12 + open * 6} ry={mouthRy} fill={look.lip} />
            <ellipse cx="210" cy="326" rx={6 + open * 3} ry={Math.max(2, mouthRy * 0.45)} fill="#7a3040" opacity="0.55" />
          </>
        ) : (
          <path
            className="host-mouth"
            d="M190 318 Q210 334 230 318"
            stroke={look.lip}
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
        )}

        <g className="host-mic">
          <rect x="248" y="430" width="22" height="118" rx="10" fill="#cfd6dc" />
          <rect x="242" y="408" width="34" height="36" rx="10" fill="#e8eef2" />
          <path d="M246 416 H272 M246 424 H272 M246 432 H272" stroke="#9aa7b0" strokeWidth="2" />
          <rect x="252" y="540" width="14" height="28" rx="4" fill="#8b959c" />
          <ellipse cx="259" cy="404" rx="22" ry="10" fill="#f4f7f8" />
        </g>
        <path
          d="M236 470 C248 448 286 448 300 474 C292 510 246 514 236 470Z"
          fill={`url(#${uid}-skin)`}
        />
      </svg>
    </div>
  )
}
