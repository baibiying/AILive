import type { ReactNode } from 'react'

const ICONS: Record<string, ReactNode> = {
  '888': (
    <>
      <path d="M6 8.2h20c1.8 0 3.2 1.4 3.2 3.2v8.2c0 1.8-1.4 3.2-3.2 3.2H14.2L8.4 27.2V22.8H6c-1.8 0-3.2-1.4-3.2-3.2v-8.2C2.8 9.6 4.2 8.2 6 8.2Z" fill="#f0b429" />
      <circle cx="11.2" cy="15.4" r="1.7" fill="#5a3208" />
      <circle cx="16" cy="15.4" r="1.7" fill="#5a3208" />
      <circle cx="20.8" cy="15.4" r="1.7" fill="#5a3208" />
    </>
  ),
  关注: (
    <>
      <circle cx="16" cy="16" r="12" fill="#ff5a7a" />
      <path d="M16 10.2v11.6M10.2 16h11.6" stroke="#fff8f1" strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  玫瑰花: (
    <>
      <path d="M16.2 29.2V19.4" stroke="#2f8a3a" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M16.4 23.2c3.8-.1 6.2-2.2 7-4.4-3.2.4-5.6 1.4-7 4.4Z" fill="#43a047" />
      <path d="M15.8 22.6c-3.2.4-5.4-1.2-6.4-3.2 2.8.2 5 1.1 6.4 3.2Z" fill="#66bb6a" />
      <circle cx="16" cy="12.6" r="7.6" fill="#e5394a" />
      <circle cx="12.2" cy="11.6" r="3.6" fill="#ff6b78" />
      <circle cx="19.2" cy="10.8" r="3.4" fill="#c62839" />
      <circle cx="16.1" cy="14.4" r="2.5" fill="#ffd5d8" />
    </>
  ),
  你真美: (
    <>
      <path d="M16 27.4 6.8 17.6C3.8 14.5 4.4 9.8 8 8.2c2.4-1.1 5 .1 6.2 2.1C15.4 8.3 18 7.1 20.4 8.2c3.6 1.6 4.2 6.3 1.2 9.4L16 27.4Z" fill="#ff6fa8" />
      <path d="M12.2 12.4c.8-1.5 2.4-2 3.6-1.2" stroke="#ffd6e8" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="23.4" cy="8.2" r="1.5" fill="#ffe08a" />
      <circle cx="26.2" cy="11.4" r="1" fill="#ffe08a" />
    </>
  ),
  香水: (
    <>
      <rect x="13.2" y="4.4" width="5.6" height="4.2" rx="1.2" fill="#d7b4ff" />
      <rect x="14.4" y="8.2" width="3.2" height="3" fill="#c89bff" />
      <path d="M10.2 12.2h11.6c1.4 0 2.4 1.2 2.2 2.6l-1.3 10.2c-.2 1.5-1.5 2.6-3 2.6h-7.4c-1.5 0-2.8-1.1-3-2.6L8 14.8c-.2-1.4.8-2.6 2.2-2.6Z" fill="#b56bff" />
      <path d="M12.2 16.4h7.6" stroke="#f3e4ff" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="16" cy="21.2" r="2.2" fill="#f0c6ff" />
    </>
  ),
  啤酒: (
    <>
      <path d="M8.4 10.2h13.2l-1.2 15.2c-.2 1.6-1.5 2.8-3.1 2.8h-4.6c-1.6 0-2.9-1.2-3.1-2.8L8.4 10.2Z" fill="#f0b429" />
      <path d="M21.4 12.4h2.6c1.6 0 2.8 1.3 2.8 2.8v3.2c0 1.6-1.2 2.8-2.8 2.8h-2.2" fill="none" stroke="#f0b429" strokeWidth="2.2" />
      <path d="M8.8 10.2c.4-2.6 2.8-4.4 5.4-3.6 1.2-2 4.2-2.2 5.8-.4 2.2-.4 4.2 1.2 4.4 3.4" fill="#fff4d2" />
      <path d="M11.2 16.6h8.4" stroke="#fff1c2" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  加油鸭: (
    <>
      <ellipse cx="14.6" cy="21.2" rx="9" ry="6.6" fill="#ffd54a" />
      <circle cx="20.8" cy="13.4" r="5.6" fill="#ffe066" />
      <circle cx="22.6" cy="12.6" r="1.2" fill="#3a2a12" />
      <path d="M25.4 14.4c2.2.2 3.8 1.2 4 2.5-1.9.3-3.5-.2-5-1.3Z" fill="#ff9f1a" />
      <path d="M8.2 19.2c-2.8.5-4.6 2.2-5 4 2.6-.2 4.6-1 6-2.6Z" fill="#ffbf2e" />
      <path d="M18.2 8.4 22.4 4.2" stroke="#c62839" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M22.4 4.2h5.2l-1.5 2.4 1.5 2.3h-5.2Z" fill="#e5394a" />
    </>
  ),
}

export function GiftIcon({ name }: { name: string }) {
  const icon = ICONS[name]
  if (!icon) return null
  return (
    <svg className="gift-icon" viewBox="0 0 32 32" aria-hidden="true">
      {icon}
    </svg>
  )
}
