import { lazy, Suspense, useEffect, useMemo, useRef, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import type { LayoutType } from '@/@types/theme'
import { useAppSelector } from '@/store/hook'
import Views from '@/views/Views'
import BlankLayout from './BlankLayout'

type LayoutComponent =
  | ComponentType<{ children: ReactNode }>
  | LazyExoticComponent<ComponentType<{ children: ReactNode }>>

const layouts: Record<LayoutType, LayoutComponent> = {
  blank: BlankLayout,
  classic: lazy(() => import('./ClassicLayout')),
  modern: lazy(() => import('./ModernLayout')),
}

export function Layouts() {
  const layoutType = useAppSelector((state) => state.theme.layout.type)
  const { pathname, hash, key } = useLocation()
  const prevPathRef = useRef<string | null>(null)

  useEffect(() => {
    const pathChanged = prevPathRef.current !== pathname
    prevPathRef.current = pathname

    if (!hash) {
      if (pathChanged) {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
      }
      return
    }

    const targetId = hash.slice(1)
    let frameId = 0
    let attempts = 0
    const maxAttempts = 20

    const scrollToTarget = () => {
      const target = document.getElementById(targetId)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
      attempts += 1
      if (attempts < maxAttempts) {
        frameId = window.requestAnimationFrame(scrollToTarget)
      }
    }

    frameId = window.requestAnimationFrame(scrollToTarget)
    return () => window.cancelAnimationFrame(frameId)
  }, [pathname, hash, key])

  const AppLayout = useMemo(() => layouts[layoutType] ?? layouts.blank, [layoutType])

  return (
    <Suspense fallback={null}>
      <AppLayout>
        <Views />
      </AppLayout>
    </Suspense>
  )
}

export default Layouts
