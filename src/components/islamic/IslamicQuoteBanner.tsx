import type { ReactNode } from 'react'

interface IslamicQuoteBannerProps {
  icon: ReactNode
  quote: string
  reference: string
}

export function IslamicQuoteBanner({
  icon,
  quote,
  reference,
}: IslamicQuoteBannerProps) {
  return (
    <aside className="islamic-quote-banner" aria-label="Qur'anic inspiration">
      <div className="islamic-quote-icon">{icon}</div>
      <div className="islamic-quote-content">
        <p className="islamic-quote-text">“{quote}”</p>
        <p className="islamic-quote-ref">— {reference}</p>
      </div>
    </aside>
  )
}
