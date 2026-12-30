import type { ReactNode } from 'react'

const iconProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

export const SunriseIcon = () => (
  <svg {...iconProps}>
    <path d="M12 3v3" />
    <path d="m4.9 7.9 2.1 2.1" />
    <path d="m19.1 7.9-2.1 2.1" />
    <path d="M3 16h18" />
    <path d="M6 19.5h12" />
    <path d="M7.5 16a4.5 4.5 0 0 1 9 0" />
  </svg>
)

export const MosqueIcon = () => (
  <svg {...iconProps}>
    <path d="M12 3c2 2.2 4.5 3.6 4.5 7v1H7.5v-1C7.5 6.6 10 5.2 12 3Z" />
    <path d="M4 21V11h16v10" />
    <path d="M3 21h18" />
    <path d="M10 21v-4a2 2 0 1 1 4 0v4" />
    <path d="M4 11V8" />
    <path d="M20 11V8" />
  </svg>
)

export const CrescentMoonIcon = () => (
  <svg {...iconProps}>
    <path d="M19 14.2A7.5 7.5 0 1 1 9.8 5a6 6 0 0 0 9.2 9.2Z" />
    <path d="M17.5 4.5v2M16.5 5.5h2" />
  </svg>
)

export const ShieldCheckIcon = () => (
  <svg {...iconProps}>
    <path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z" />
    <path d="m9 12.2 2 2 4-4.2" />
  </svg>
)

export const HeartIcon = () => (
  <svg {...iconProps}>
    <path d="M12 20s-7-4.4-8.5-8.7C2.3 7.8 4.6 4.8 7.8 4.8c2 0 3.3 1.1 4.2 2.4.9-1.3 2.2-2.4 4.2-2.4 3.2 0 5.5 3 4.3 6.5C19 15.6 12 20 12 20Z" />
  </svg>
)

export const TasbihIcon = () => (
  <svg {...iconProps}>
    <circle cx="12" cy="4.8" r="1.4" />
    <circle cx="16.2" cy="6.4" r="1.3" />
    <circle cx="18.2" cy="10.4" r="1.3" />
    <circle cx="16.8" cy="14.5" r="1.3" />
    <circle cx="13.8" cy="17.1" r="1.3" />
    <circle cx="10.2" cy="17.1" r="1.3" />
    <circle cx="7.2" cy="14.5" r="1.3" />
    <circle cx="5.8" cy="10.4" r="1.3" />
    <circle cx="7.8" cy="6.4" r="1.3" />
    <path d="M12 18.4v2.8M10.8 21.2h2.4" />
  </svg>
)

export const OpenBookIcon = () => (
  <svg {...iconProps}>
    <path d="M12 6.5C9.7 5.2 6.5 4.8 3.5 5.4v12.8c3-.6 6.2-.2 8.5 1.3 2.3-1.5 5.5-1.9 8.5-1.3V5.4c-3-.6-6.2-.2-8.5 1.1Z" />
    <path d="M12 6.5v13" />
  </svg>
)

export const SparkleIcon = () => (
  <svg {...iconProps}>
    <path d="M12 3.5c.8 4.2 3.3 6.7 7.5 7.5-4.2.8-6.7 3.3-7.5 7.5-.8-4.2-3.3-6.7-7.5-7.5 4.2-.8 6.7-3.3 7.5-7.5Z" />
    <path d="M18.5 16.5c.3 1.5 1 2.2 2.5 2.5-1.5.3-2.2 1-2.5 2.5-.3-1.5-1-2.2-2.5-2.5 1.5-.3 2.2-1 2.5-2.5Z" />
  </svg>
)

export const CompassIcon = () => (
  <svg {...iconProps}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="m15.2 8.8-1.9 4.5-4.5 1.9 1.9-4.5 4.5-1.9Z" />
  </svg>
)

export const LeafIcon = () => (
  <svg {...iconProps}>
    <path d="M5 19c7.5 0 13-5.2 14-14-8.8 1-14 6.5-14 14Z" />
    <path d="M5 19c2.8-3.5 6.2-6.5 10.2-8.8" />
  </svg>
)

export const UsersIcon = () => (
  <svg {...iconProps}>
    <circle cx="9" cy="8.5" r="2.8" />
    <path d="M3.8 18.8a5.2 5.2 0 0 1 10.4 0" />
    <circle cx="16.5" cy="9.5" r="2.2" />
    <path d="M15.6 14.3a4.3 4.3 0 0 1 4.6 4.5" />
  </svg>
)

export const CloudRainIcon = () => (
  <svg {...iconProps}>
    <path d="M6.8 15.2A4 4 0 0 1 7.6 7.4a5 5 0 0 1 9.5 1.4 3.4 3.4 0 0 1 .4 6.4H6.8Z" />
    <path d="m8.8 18-1 2.2M12.5 18l-1 2.2M16.2 18l-1 2.2" />
  </svg>
)

export const UtensilsIcon = () => (
  <svg {...iconProps}>
    <path d="M7 4v7a2.5 2.5 0 0 0 2.5 2.5V20" />
    <path d="M12 4v6.5M9.5 4v6.5" />
    <path d="M17 4c-1.8 1.5-2.5 4-2.5 6.8V13H17v7" />
  </svg>
)

export const ArchIcon = () => (
  <svg {...iconProps}>
    <path d="M12 3.5C8 6.8 6 9.8 6 14v6.5h12V14c0-4.2-2-7.2-6-10.5Z" />
    <path d="M9.5 20.5v-4.2a2.5 2.5 0 0 1 5 0v4.2" />
  </svg>
)

export const CoinsIcon = () => (
  <svg {...iconProps}>
    <ellipse cx="12" cy="7.5" rx="6.5" ry="2.8" />
    <path d="M5.5 7.5v4.5c0 1.6 2.9 2.8 6.5 2.8s6.5-1.2 6.5-2.8V7.5" />
    <path d="M5.5 12v4.5c0 1.6 2.9 2.8 6.5 2.8s6.5-1.2 6.5-2.8V12" />
  </svg>
)

export const SmilePeaceIcon = () => (
  <svg {...iconProps}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M9 10.2h.01M15 10.2h.01" />
    <path d="M8.5 14.3a4.2 4.2 0 0 0 7 0" />
  </svg>
)

export const SearchGlassIcon = ({ className }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="11" cy="11" r="7" />
    <path d="m16.5 16.5 4 4" />
  </svg>
)

export function getDuaCategoryIcon(topic: string): ReactNode {
  const t = topic.toLowerCase()
  if (t.includes('forgive') || t.includes('repent')) return <HeartIcon />
  if (t.includes('guidance') || t.includes('faith') || t.includes('strength')) return <CompassIcon />
  if (t.includes('protect') || t.includes('evil') || t.includes('harm')) return <ShieldCheckIcon />
  if (t.includes('knowledge') || t.includes('wisdom')) return <SparkleIcon />
  if (t.includes('rizq') || t.includes('wealth') || t.includes('blessing')) return <CoinsIcon />
  if (t.includes('parent') || t.includes('family') || t.includes('child')) return <UsersIcon />
  if (t.includes('health') || t.includes('heal') || t.includes('well-being')) return <LeafIcon />
  if (t.includes('anxiety') || t.includes('difficult') || t.includes('patience')) return <SmilePeaceIcon />
  if (t.includes('jannah') || t.includes('hereafter') || t.includes('hellfire')) return <ArchIcon />
  if (t.includes('daily') || t.includes('remembrance')) return <SunriseIcon />
  if (t.includes('gratitude')) return <SunriseIcon />
  if (t.includes('character')) return <HeartIcon />
  return <OpenBookIcon />
}

export function getZikrCategoryIcon(topic: string): ReactNode {
  const t = topic.toLowerCase()
  if (t.includes('after-prayer') || t.includes('masjid') || t.includes('adhan') || t.includes('salah') || t.includes('prayer')) {
    return <MosqueIcon />
  }
  if (t.includes('morning') || t.includes('evening') || t.includes('everyday') || t.includes('daily life')) {
    return <SunriseIcon />
  }
  if (t.includes('sleep') || t.includes('night')) return <CrescentMoonIcon />
  if (t.includes('protect') || t.includes('special occasion')) return <ShieldCheckIcon />
  if (t.includes('travel')) return <CompassIcon />
  if (t.includes('weather') || t.includes('nature')) return <CloudRainIcon />
  if (t.includes('food')) return <UtensilsIcon />
  if (t.includes('social') || t.includes('gathering')) return <UsersIcon />
  if (t.includes('illness') || t.includes('healing')) return <LeafIcon />
  if (t.includes('calamity') || t.includes('resilience')) return <SmilePeaceIcon />
  if (t.includes('istighfar') || t.includes('guidance')) return <HeartIcon />
  return <TasbihIcon />
}
