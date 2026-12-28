import { Suspense, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import AppRoute from '@/components/route/AppRoute'
import AuthorityCheck from '@/components/route/AuthorityCheck'
import ProtectedRoute from '@/components/route/ProtectedRoute'
import PublicRoute from '@/components/route/PublicRoute'
import appConfig from '@/configs/app.config'
import { protectedRoutes, publicRoutes } from '@/configs/routes.config'
import useAuth from '@/utils/hooks/useAuth'
import { APPLE_PAGE_ENTER, APPLE_PAGE_EXIT } from '@/utils/motion'

function AllRoutes() {
  const { authority } = useAuth()
  const location = useLocation()
  const [animating, setAnimating] = useState(false)

  const handleExitComplete = () => {
    if (!location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    }
  }

  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={handleExitComplete}>
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0, transition: APPLE_PAGE_ENTER }}
        exit={{ opacity: 0, y: -6, transition: APPLE_PAGE_EXIT }}
        onAnimationStart={() => setAnimating(true)}
        onAnimationComplete={() => setAnimating(false)}
        style={{
          flex: '1 0 auto',
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100%',
          willChange: animating ? 'transform, opacity' : 'auto',
        }}
      >
        <Routes location={location}>
          <Route path="/" element={<PublicRoute />}>
            {publicRoutes.map((route) => (
              <Route
                key={route.key}
                path={route.path}
                element={
                  <AppRoute routeKey={route.key} component={route.component} meta={route.meta} />
                }
              />
            ))}
          </Route>
          <Route path="/" element={<ProtectedRoute />}>
            <Route path="/" element={<Navigate replace to={appConfig.authenticatedEntryPath} />} />
            {protectedRoutes.map((route) => (
              <Route
                key={route.key}
                path={route.path}
                element={
                  <AuthorityCheck userAuthority={authority} authority={route.authority}>
                    <AppRoute routeKey={route.key} component={route.component} meta={route.meta} />
                  </AuthorityCheck>
                }
              />
            ))}
          </Route>
          <Route path="*" element={<Navigate replace to="/" />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  )
}

export function Views() {
  return (
    <Suspense fallback={null}>
      <AllRoutes />
    </Suspense>
  )
}

export default Views
