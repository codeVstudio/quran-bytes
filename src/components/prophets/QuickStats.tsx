const STATS = [
  { value: '25', label: 'Quran-named', sub: 'Explicitly mentioned in the Qur’an' },
  { value: '124,000', label: 'Total sent', sub: 'Reported in Musnad Ahmad' },
  { value: '315', label: 'Rasul', sub: 'Messengers with divine missions' },
  { value: '~45', label: 'Documented', sub: 'Qur’an, Hadith, debated & clarified' },
]

export function QuickStats() {
  return (
    <section aria-label="Prophets quick statistics" className="qb-stats-grid">
      {STATS.map((stat) => (
        <div key={stat.label} className="qb-stat-card">
          <p className="qb-stat-value">{stat.value}</p>
          <p className="qb-stat-label">{stat.label}</p>
          <p className="qb-stat-sub">{stat.sub}</p>
        </div>
      ))}
    </section>
  )
}

export default QuickStats
