import { createElement, lazy } from 'react'
import { Navigate } from 'react-router-dom'
import type { Routes } from '@/@types/routes'
import HomeView from '@/views/home/HomeView'

const ForgotPasswordView = lazy(() => import('@/views/auth/ForgotPassword/ForgotPasswordView'))
const ReadQuranRedirect = () => createElement(Navigate, { to: '/read', replace: true })
const DuaHadithRedirect = () => createElement(Navigate, { to: '/duas', replace: true })

const publicRoutes: Routes = [
  {
    key: 'home',
    path: '/',
    component: HomeView,
    authority: [],
  },
  {
    key: 'getStarted',
    path: '/get-started',
    component: lazy(() => import('@/views/getStarted/GetStartedView')),
    authority: [],
  },
  {
    key: 'about',
    path: '/about',
    component: lazy(() => import('@/views/about/AboutView')),
    authority: [],
  },
  {
    key: 'vision',
    path: '/vision',
    component: lazy(() => import('@/views/vision/VisionView')),
    authority: [],
  },
  {
    key: 'contact',
    path: '/contact',
    component: lazy(() => import('@/views/contact/ContactView')),
    authority: [],
  },
  {
    key: 'readQuranCategories',
    path: '/read-quran',
    component: ReadQuranRedirect,
    authority: [],
  },
  {
    key: 'readQuran',
    path: '/read',
    component: lazy(() => import('@/views/read/ReadQuranView')),
    authority: [],
  },
  {
    key: 'yassarnalQuran',
    path: '/yassarnal-quran',
    component: lazy(() => import('@/views/yassarnal/YassarnalQuranView')),
    authority: [],
  },
  {
    key: 'quranTranslation',
    path: '/translation',
    component: lazy(() => import('@/views/understand/QuranTranslationView')),
    authority: [],
  },
  {
    key: 'duas',
    path: '/duas',
    component: lazy(() => import('@/views/practice/DuaHadithView')),
    authority: [],
  },
  {
    key: 'duaHadithRedirect',
    path: '/dua-hadith',
    component: DuaHadithRedirect,
    authority: [],
  },
  {
    key: 'zikr',
    path: '/zikr',
    component: lazy(() => import('@/views/practice/ZikrView')),
    authority: [],
  },
  {
    key: 'readingTracker',
    path: '/reading-tracker',
    component: lazy(() => import('@/views/tracker/ReadingTrackerView')),
    authority: [],
  },
  {
    key: 'memorize',
    path: '/memorize',
    component: lazy(() => import('@/views/memorize/MemorizationHomeView')),
    authority: [],
  },
  {
    key: 'memorizeDuas',
    path: '/memorize/duas',
    component: lazy(() =>
      import('@/views/memorize/MemorizationListView').then((m) => ({
        default: m.MemorizationDuasListView,
      })),
    ),
    authority: [],
  },
  {
    key: 'memorizeZikr',
    path: '/memorize/zikr',
    component: lazy(() =>
      import('@/views/memorize/MemorizationListView').then((m) => ({
        default: m.MemorizationZikrListView,
      })),
    ),
    authority: [],
  },
  {
    key: 'memorizePractice',
    path: '/memorize/:kind/:id',
    component: lazy(() => import('@/views/memorize/MemorizationPracticeView')),
    authority: [],
  },
  {
    key: 'prophets',
    path: '/prophets',
    component: lazy(() => import('@/views/prophets/ProphetsExplorePage')),
    authority: [],
  },
  {
    key: 'prophetsFeatured',
    path: '/prophets/featured',
    component: lazy(() => import('@/views/prophets/ProphetsFeaturedPage')),
    authority: [],
  },
  {
    key: 'prophetsCategory',
    path: '/prophets/category/:type',
    component: lazy(() => import('@/views/prophets/ProphetsCategoryPage')),
    authority: [],
  },
  {
    key: 'prophetDetail',
    path: '/prophets/:slug',
    component: lazy(() => import('@/views/prophets/ProphetDetailPage')),
    authority: [],
  },
  {
    key: 'assistant',
    path: '/assistant',
    component: lazy(() => import('@/views/assistant/AssistantView')),
    authority: [],
  },
  {
    key: 'login',
    path: '/login',
    component: lazy(() => import('@/views/auth/Login/LoginView')),
    authority: [],
  },
  {
    key: 'signup',
    path: '/signup',
    component: lazy(() => import('@/views/auth/SignUp/SignUpView')),
    authority: [],
  },
  {
    key: 'forgotPassword',
    path: '/forgot-password',
    component: ForgotPasswordView,
    authority: [],
  },
  {
    key: 'forgotPasswordUnderscore',
    path: '/forgot_password',
    component: ForgotPasswordView,
    authority: [],
  },
  {
    key: 'authCallback',
    path: '/auth/callback',
    component: lazy(() => import('@/views/auth/OAuthCallback/OAuthCallbackView')),
    authority: [],
  },
  {
    key: 'privacyPolicy',
    path: '/privacy-policy',
    component: lazy(() => import('@/views/legal/PrivacyPolicyView')),
    authority: [],
  },
  {
    key: 'termsOfService',
    path: '/terms-of-service',
    component: lazy(() => import('@/views/legal/TermsOfServiceView')),
    authority: [],
  },
  {
    key: 'cookiePolicy',
    path: '/cookie-policy',
    component: lazy(() => import('@/views/legal/CookiePolicyView')),
    authority: [],
  },
  {
    key: 'welcome',
    path: '/welcome',
    component: lazy(() => import('@/views/pages/Welcome/Welcome')),
    authority: [],
  },
  {
    key: 'accessDenied',
    path: '/access-denied',
    component: lazy(() => import('@/views/pages/AccessDenied/AccessDenied')),
    authority: [],
  },
]

export default publicRoutes
