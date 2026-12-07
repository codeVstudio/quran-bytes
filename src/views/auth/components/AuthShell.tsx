import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import SubpageLayout from '@/components/layouts/SubpageLayout'

export interface AuthShellProps {
  kicker: string
  title: ReactNode
  subtitle: string
  children: ReactNode
}

const FEATURE_HIGHLIGHTS = [
  {
    id: 'read',
    lines: ['Read', 'Qur’an'],
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 6.8C9.8 5.2 6.4 4.5 3.5 5v13.2c2.9-.5 6.3.2 8.5 1.8 2.2-1.6 5.6-2.3 8.5-1.8V5c-2.9-.5-6.3.2-8.5 1.8Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M12 6.8v13.2" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    ),
  },
  {
    id: 'progress',
    lines: ['Track', 'Progress'],
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 20V14M12 20V6M19 20V10" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'bookmarks',
    lines: ['Save', 'Bookmarks'],
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M6.5 4.5h11a1 1 0 0 1 1 1V20l-6.5-4.2L5.5 20V5.5a1 1 0 0 1 1-1Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
]

export function AuthShell({ kicker, title, subtitle, children }: AuthShellProps) {
  const backdrop = (
    <div className="auth-sanctuary-backdrop" aria-hidden="true">
      <img
        src="/img/login-sanctuary.jpg"
        alt=""
        className="auth-sanctuary-img"
        loading="eager"
        decoding="async"
      />
      <div className="auth-sanctuary-scrim" />
    </div>
  )

  return (
    <SubpageLayout
      shellClassName="auth-shell auth-sanctuary-shell"
      containerClassName="auth-sanctuary-container"
      backdrop={backdrop}
    >
      <div className="auth-sanctuary-grid">
        <section className="auth-brand-col" aria-label="Quran Bytes platform overview">
          <nav className="subpage-breadcrumb auth-sanctuary-breadcrumb" aria-label="Back navigation">
            <Link to="/" className="back-link">
              <span aria-hidden="true">←</span> Back to Home
            </Link>
          </nav>

          <p className="auth-tagline-pill">Learn &bull; Read &bull; Reflect &bull; Progress</p>

          <h2 className="auth-sanctuary-heading">
            Quran <em>Bytes.</em>
          </h2>

          <p className="auth-sanctuary-desc">
            A simple and focused platform to read the Qur’an, track your progress, and build a
            consistent connection with Allah.
          </p>

          <ul className="auth-features-row" aria-label="Platform highlights">
            {FEATURE_HIGHLIGHTS.map((item) => (
              <li key={item.id} className="auth-feature-item">
                <span className="auth-feature-badge">{item.icon}</span>
                <span className="auth-feature-label">
                  {item.lines[0]}
                  <br />
                  {item.lines[1]}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div className="auth-card-col">
          <section className="auth-card" aria-labelledby="auth-heading">
            <svg className="auth-card-star" viewBox="0 0 40 40" aria-hidden="true">
              <use href="#icon-star" />
            </svg>
            <p className="label subpage-kicker">{kicker}</p>
            <h1 id="auth-heading" className="auth-title">
              {title}
            </h1>
            <p className="auth-subtitle">{subtitle}</p>

            {children}
          </section>
        </div>
      </div>
    </SubpageLayout>
  )
}

export default AuthShell
