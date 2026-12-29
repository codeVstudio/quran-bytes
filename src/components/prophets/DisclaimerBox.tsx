import { InfoIcon } from './ProphetIcons'

export function DisclaimerBox() {
  return (
    <aside aria-label="Scholarly disclaimer" className="qb-notice">
      <div className="flex items-start gap-3.5">
        <span className="mt-0.5 shrink-0" style={{ color: 'var(--gold-text)' }}>
          <InfoIcon className="w-5 h-5" />
        </span>
        <div>
          <h2 className="qb-notice-title">Scholarly Note &amp; Disclaimer</h2>
          <p className="qb-notice-body">
            The Quran mentions 25 prophets by name. The Prophet Muhammad ﷺ informed us that Allah
            sent approximately 124,000 prophets in total (Musnad Ahmad). Additional names come from
            authentic hadith, classical tafsir (Ibn Kathir, al-Tabari), and Islamic historical works.
            Some figures are debated among scholars. This page is an educational summary and is not
            a substitute for scholarly works.
          </p>
        </div>
      </div>
    </aside>
  )
}

export default DisclaimerBox
