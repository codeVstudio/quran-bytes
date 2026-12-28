import { useEffect, useRef } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { MotionConfig } from 'framer-motion'
import SvgDefs from '@/assets/svg/SvgDefs'
import Layouts from '@/components/layouts/Layouts'
import IntroOverlay from '@/components/shared/IntroOverlay'
import store from '@/store'
import { useAppDispatch } from '@/store/hook'
import { fetchCurrentUser } from '@/store/slices/auth/sessionSlice'
import { readStoredTokenFromStorage } from '@/utils/tokenStorage'
import '@/locales/i18n'

let didInitSessionCheck = false

function AuthSessionInitializer() {
  const dispatch = useAppDispatch()
  const initializedRef = useRef(false)

  useEffect(() => {
    if (initializedRef.current || didInitSessionCheck) return
    initializedRef.current = true
    didInitSessionCheck = true

    if (typeof window !== 'undefined' && window.location.pathname === '/auth/callback') {
      return
    }

    const existingToken = readStoredTokenFromStorage()
    if (existingToken) {
      void dispatch(fetchCurrentUser(existingToken))
    }
  }, [dispatch])

  return null
}

export function App() {
  return (
    <Provider store={store}>
      <MotionConfig reducedMotion="user">
        <AuthSessionInitializer />
        <SvgDefs />
        <IntroOverlay />
        <BrowserRouter>
          <Layouts />
        </BrowserRouter>
      </MotionConfig>
    </Provider>
  )
}

export default App
