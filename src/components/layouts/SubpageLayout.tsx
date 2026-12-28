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

export function SubpageLayout({
  shellClassName,
  containerClassName,
  backdrop,
  hideFooter,
  children,
}: SubpageLayoutProps) {
  const { pathname } = useLocation()
  const isImmersive = hideFooter ?? isExploreWorkspacePath(pathname)
  const showFooter = pathname === '/' && !isImmersive

  return (
    <div className="subpage-page">
      <main
        id="main"
        className={cn('subpage-shell', isImmersive && 'is-immersive-shell', shellClassName)}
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
