import type { Transition } from 'framer-motion'

export const APPLE_EASE = [0.22, 1, 0.36, 1] as const

export const APPLE_SPRING: Transition = {
  type: 'spring',
  stiffness: 320,
  damping: 32,
  mass: 0.9,
}

export const APPLE_SNAPPY_SPRING: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 34,
  mass: 0.85,
}

export const AI_MORPH_SPRING: Transition = {
  type: 'spring',
  stiffness: 500,
  damping: 38,
  mass: 0.7,
}

export const AI_BACKDROP_TRANSITION: Transition = {
  duration: 0.16,
  ease: APPLE_EASE,
}

export const AI_CONTENT_TRANSITION: Transition = {
  duration: 0.12,
  ease: APPLE_EASE,
}

export const APPLE_PAGE_ENTER: Transition = {
  duration: 0.26,
  ease: APPLE_EASE,
}

export const APPLE_PAGE_EXIT: Transition = {
  duration: 0.16,
  ease: APPLE_EASE,
}

export const PILL_HOVER = { scale: 1.02 }
export const PILL_TAP = { scale: 0.97 }

export const LAYOUT_IDS = {
  aiMorph: 'qb-ai-morph',
} as const
