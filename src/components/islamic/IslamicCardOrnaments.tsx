import type { ReactNode } from 'react'

const baseProps = {
  viewBox: '0 0 64 64',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.15,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

/* ==========================================================================
   DUA ORNAMENT FAMILY — Architectural & Geometric (Supplication / Guidance)
   Purely abstract: zero living beings, zero faces, zero sacred text.
   ========================================================================== */

/** Mihrab-inspired pointed arch ornament */
export const MihrabArchOrnament = () => (
  <svg {...baseProps}>
    <path d="M16 54V30c0-10 8-17 16-22 8 5 16 12 16 22v24" />
    <path d="M22 54V32c0-7.5 5-12.5 10-16.5 5 4 10 9 10 16.5v22" />
    <path d="M12 54h40" />
    <rect x="29" y="34" width="6" height="6" transform="rotate(45 32 37)" />
  </svg>
)

/** Eight-point Islamic geometric star (Rub al-Hizb) */
export const EightPointStarOrnament = () => (
  <svg {...baseProps}>
    <rect x="17" y="17" width="30" height="30" rx="1" />
    <rect x="17" y="17" width="30" height="30" rx="1" transform="rotate(45 32 32)" />
    <rect x="25" y="25" width="14" height="14" transform="rotate(45 32 32)" />
    <circle cx="32" cy="32" r="3.5" />
  </svg>
)

/** Symmetrical geometric lattice ornament (floral-free) */
export const GeometricLatticeOrnament = () => (
  <svg {...baseProps}>
    <polygon points="32,8 52,20 52,44 32,56 12,44 12,20" />
    <polygon points="32,16 45,24 45,40 32,48 19,40 19,24" />
    <path d="M32 8v48M12 20l40 24M52 20L12 44" strokeOpacity="0.65" />
    <circle cx="32" cy="32" r="3" />
  </svg>
)

/** Lantern-inspired geometric outline */
export const GeometricLanternOrnament = () => (
  <svg {...baseProps}>
    <path d="M32 6v6" />
    <path d="M26 16h12l-2-4h-8l-2 4Z" />
    <polygon points="24,18 40,18 45,34 39,48 25,48 19,34" />
    <path d="M24 18l8 30 8-30" strokeOpacity="0.6" />
    <path d="M20 34h24" strokeOpacity="0.6" />
    <path d="M27 52h10" />
  </svg>
)

/** Layered double ornamental arch pattern */
export const LayeredArchOrnament = () => (
  <svg {...baseProps}>
    <path d="M10 52V28c0-11 10-18 22-21 12 3 22 10 22 21v24" />
    <path d="M17 52V30c0-8.5 7-14 15-16.5 8 2.5 15 8 15 16.5v22" />
    <path d="M24 52V33c0-5.5 3.5-9.5 8-11.5 4.5 2 8 6 8 11.5v19" />
    <path d="M8 52h48" />
    <path d="M28 52v-8l4-4 4 4v8" />
  </svg>
)

/* ==========================================================================
   ZIKR ORNAMENT FAMILY — Circular & Rhythmic (Remembrance / Continuity)
   Visually distinct from the Dua architectural/star family.
   ========================================================================== */

/** Tasbih-inspired circular bead arrangement */
export const TasbihBeadsOrnament = () => (
  <svg {...baseProps}>
    <circle cx="32" cy="30" r="19" strokeOpacity="0.35" />
    <circle cx="32" cy="11" r="2.2" />
    <circle cx="43.2" cy="14.6" r="2" />
    <circle cx="50.1" cy="24.1" r="2" />
    <circle cx="50.1" cy="35.9" r="2" />
    <circle cx="43.2" cy="45.4" r="2" />
    <circle cx="32" cy="49" r="2.2" />
    <circle cx="20.8" cy="45.4" r="2" />
    <circle cx="13.9" cy="35.9" r="2" />
    <circle cx="13.9" cy="24.1" r="2" />
    <circle cx="20.8" cy="14.6" r="2" />
    <path d="M32 51v7M29.5 58h5" />
  </svg>
)

/** Concentric remembrance circles */
export const ConcentricCirclesOrnament = () => (
  <svg {...baseProps}>
    <circle cx="32" cy="32" r="24" strokeOpacity="0.55" />
    <circle cx="32" cy="32" r="17" />
    <circle cx="32" cy="32" r="10.5" strokeOpacity="0.8" />
    <circle cx="32" cy="32" r="4" />
  </svg>
)

/** Repeating small geometric dot ring */
export const DotRhythmOrnament = () => (
  <svg {...baseProps}>
    <circle cx="32" cy="32" r="13" strokeDasharray="1.8 4.2" />
    <circle cx="32" cy="32" r="20" strokeDasharray="1.5 5.2" />
    <circle cx="32" cy="32" r="25" strokeOpacity="0.35" />
    <circle cx="32" cy="32" r="3" />
  </svg>
)

/** Circular Islamic geometric polygon ring */
export const PolygonRingOrnament = () => (
  <svg {...baseProps}>
    <circle cx="32" cy="32" r="23" strokeOpacity="0.55" />
    <polygon points="32,12 49,22 49,42 32,52 15,42 15,22" />
    <circle cx="32" cy="32" r="11" strokeOpacity="0.7" />
    <circle cx="32" cy="32" r="2.6" />
  </svg>
)

/** Minimal radial lines inspired by repetition and continuity */
export const RadialContinuityOrnament = () => (
  <svg {...baseProps}>
    <circle cx="32" cy="32" r="8" />
    <path d="M32 9v8M32 47v8M9 32h8M47 32h8" />
    <path d="m15.7 15.7 5.7 5.7M42.6 42.6l5.7 5.7M48.3 15.7l-5.7 5.7M21.4 42.6l-5.7 5.7" strokeOpacity="0.7" />
    <circle cx="32" cy="32" r="24" strokeOpacity="0.35" />
  </svg>
)

export function getDuaOrnament(topic: string): ReactNode {
  const t = topic.toLowerCase()
  if (t.includes('forgive') || t.includes('repent') || t.includes('jannah') || t.includes('hereafter')) {
    return <MihrabArchOrnament />
  }
  if (t.includes('guidance') || t.includes('faith') || t.includes('knowledge') || t.includes('wisdom')) {
    return <GeometricLanternOrnament />
  }
  if (t.includes('protect') || t.includes('evil') || t.includes('harm') || t.includes('anxiety') || t.includes('patience')) {
    return <EightPointStarOrnament />
  }
  if (t.includes('parent') || t.includes('family') || t.includes('health') || t.includes('rizq') || t.includes('wealth')) {
    return <LayeredArchOrnament />
  }
  return <GeometricLatticeOrnament />
}

export function getZikrOrnament(topic: string): ReactNode {
  const t = topic.toLowerCase()
  if (t.includes('after-prayer') || t.includes('tasbih') || t.includes('tahmid') || t.includes('numeric')) {
    return <TasbihBeadsOrnament />
  }
  if (t.includes('morning') || t.includes('evening') || t.includes('sleep') || t.includes('night') || t.includes('everyday') || t.includes('daily')) {
    return <ConcentricCirclesOrnament />
  }
  if (t.includes('istighfar') || t.includes('tahlil') || t.includes('takbir') || t.includes('comprehensive')) {
    return <DotRhythmOrnament />
  }
  if (t.includes('protect') || t.includes('masjid') || t.includes('adhan') || t.includes('salah') || t.includes('prayer')) {
    return <PolygonRingOrnament />
  }
  return <RadialContinuityOrnament />
}
