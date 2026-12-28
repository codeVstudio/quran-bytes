export interface HadithCategory {
  id: string
  title: string
  arabicTitle: string
  source: string
  description: string
}

export const HADITH_CATEGORIES: HadithCategory[] = [
  {
    id: 'faith-and-belief',
    title: 'Faith & Belief (Iman)',
    arabicTitle: 'الإيمان',
    source: 'Sunnah.com · Verified Collections',
    description: 'Core narrations on belief, sincerity, and the pillars of Islam.',
  },
  {
    id: 'prayer-salah',
    title: 'Prayer (Salah)',
    arabicTitle: 'الصلاة',
    source: 'Sunnah.com · Verified Collections',
    description: 'Guidance on purification, daily prayers, and congregational worship.',
  },
  {
    id: 'fasting-and-charity',
    title: 'Fasting & Charity (Sawm & Zakat)',
    arabicTitle: 'الصيام والزكاة',
    source: 'Sunnah.com · Verified Collections',
    description: 'Prophetic teachings on Ramadan, voluntary fasting, and giving.',
  },
  {
    id: 'knowledge',
    title: 'Knowledge & Qur’an',
    arabicTitle: 'العلم والقرآن',
    source: 'Sunnah.com · Verified Collections',
    description: 'Virtues of seeking beneficial knowledge and reciting the Qur’an.',
  },
  {
    id: 'character-and-manners',
    title: 'Character & Manners (Adab)',
    arabicTitle: 'الأدب والأخلاق',
    source: 'Sunnah.com · Verified Collections',
    description: 'Kindness, honesty, gentleness, and excellence in conduct.',
  },
  {
    id: 'patience-and-trials',
    title: 'Patience & Trials (Sabr)',
    arabicTitle: 'الصبر والابتلاء',
    source: 'Sunnah.com · Verified Collections',
    description: 'Perseverance, gratitude in ease, and hope during hardship.',
  },
  {
    id: 'forgiveness-and-mercy',
    title: 'Forgiveness & Mercy',
    arabicTitle: 'المغفرة والرحمة',
    source: 'Sunnah.com · Verified Collections',
    description: 'Repentance, seeking pardon, and the vastness of Allah’s mercy.',
  },
  {
    id: 'remembrance-and-dhikr',
    title: 'Remembrance (Dhikr)',
    arabicTitle: 'الذكر',
    source: 'Sunnah.com · Verified Collections',
    description: 'Morning, evening, and daily Prophetic remembrances.',
  },
]
