import { lazy } from 'react'
import type { Routes } from '@/@types/routes'
import publicRoutes from './publicRoutes'

export const protectedRoutes: Routes = [
  {
    key: 'profile',
    path: '/profile',
    component: lazy(() => import('@/views/profile/ProfileView')),
    authority: [],
  },
]

export { publicRoutes }
