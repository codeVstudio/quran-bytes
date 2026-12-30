import type { ReactNode } from 'react'
import './islamic.css'

interface IslamicPageBackgroundProps {
  children: ReactNode
  className?: string
}

export function IslamicPageBackground({ children, className }: IslamicPageBackgroundProps) {
  return (
    <div className={className ? `islamic-page ${className}` : 'islamic-page'}>
      <div className="islamic-backdrop" aria-hidden="true">
        {/* Authentic Al-Masjid an-Nabawi Green Dome background photograph */}
        <img
          src="/img/madinah-green-dome.jpg"
          alt=""
          className="islamic-backdrop-photo"
          loading="eager"
          decoding="async"
        />

        {/* Soft pastel mint-green and warm parchment overlay for legibility */}
        <div className="islamic-backdrop-overlay" />

        {/* Subtle twinkling stars */}
        <svg className="islamic-backdrop-stars" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice">
          <g fill="#ffffff" fillOpacity="0.62">
            <path d="M180 58l3 10 10 3-10 3-3 10-3-10-10-3 10-3Z" />
            <path d="M360 104l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" />
            <path d="M512 44l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z" />
            <path d="M710 82l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" />
            <path d="M890 50l3 11 11 3-11 3-3 11-3-11-11-3 11-3Z" />
            <circle cx="270" cy="38" r="2" />
            <circle cx="445" cy="72" r="1.7" />
            <circle cx="620" cy="122" r="1.9" />
            <circle cx="810" cy="40" r="2" />
            <circle cx="145" cy="142" r="1.7" />
          </g>
        </svg>

        {/* Soft glowing crescent moon */}
        <svg className="islamic-backdrop-moon" viewBox="0 0 100 100">
          <defs>
            <radialGradient id="qbMoonGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fffdf4" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#fffdf4" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="46" fill="url(#qbMoonGlow)" />
          <path d="M64 20a30 30 0 1 0 16 54A24 24 0 1 1 64 20Z" fill="#faf6e8" />
        </svg>
      </div>

      <div className="islamic-container">{children}</div>
    </div>
  )
}
