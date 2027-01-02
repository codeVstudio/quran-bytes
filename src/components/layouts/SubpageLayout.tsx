import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import Footer from '@/components/template/Footer'
import { isExploreWorkspacePath } from '@/configs/app.config'
import { cn } from '@/utils/classNames'

export interface SubpageLayoutProps {
  shellClassName?: string
  containerClassName?: string
  backdrop?: ReactNode
  hideFooter?: boolean
  children: ReactNode
}

const EXCLUDED_PATTERN_PATHS = new Set([
  '/',
  '/get-started',
  '/login',
  '/signup',
  '/forgot-password',
  '/forgot_password',
  '/auth/callback',
])

export function SubpageLayout({
  shellClassName,
  containerClassName,
  backdrop,
  hideFooter,
  children,
}: SubpageLayoutProps) {
  const { pathname } = useLocation()
  const normalizedPath = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/'
  const isImmersive = hideFooter ?? isExploreWorkspacePath(pathname)
  const showFooter = pathname === '/' && !isImmersive
  const showPatternBg = !EXCLUDED_PATTERN_PATHS.has(normalizedPath)

  return (
    <div className="subpage-page">
      <main
        id="main"
        className={cn(
          'subpage-shell',
          isImmersive && 'is-immersive-shell',
          showPatternBg && 'has-geometric-pattern',
          shellClassName,
        )}
      >
        {backdrop}
        <div className={cn('subpage-container', containerClassName)}>
          {children}
        </div>
      </main>
      {showFooter && (
        <div className="subpage-footer-band">
          <div className="subpage-container">
            <Footer />
          </div>
        </div>
      )}
    </div>
  )
}

export default SubpageLayout
