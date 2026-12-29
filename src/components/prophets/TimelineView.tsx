export interface TimelineViewProps {
  events: string[]
}

export function TimelineView({ events }: TimelineViewProps) {
  return (
    <ol
      className="relative space-y-4 border-l-2 pl-6"
      style={{ borderColor: '#c6ccba' }}
    >
      {events.map((event, index) => (
        <li key={index} className="relative">
          <span
            aria-hidden="true"
            className="absolute -left-[35px] top-2 flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-white"
            style={{ background: 'var(--green)' }}
          >
            {index + 1}
          </span>
          <div className="qb-timeline-item">
            <p className="text-[14.5px] leading-relaxed" style={{ color: 'var(--ink)' }}>
              {event}
            </p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export default TimelineView
