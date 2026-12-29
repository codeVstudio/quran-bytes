export interface YassarnalLessonEntry {
  number: number
  title: string
  arabicTitle: string
  startPage: number
  endPage: number
}

export interface YassarnalPageData {
  pageNumber: number
  image: string
  lessonNumber: number
  lessonTitle: string
  englishText: string
}

export const TOTAL_YASSARNAL_PAGES = 89

export const YASSARNAL_LESSONS: YassarnalLessonEntry[] = [
  { number: 0, title: 'Arabic Alphabet & Phonetic Names', arabicTitle: 'حروف الهجاء', startPage: 1, endPage: 1 },
  { number: 1, title: 'Lesson 1 — The Dot (Nuqtah)', arabicTitle: 'الدرس الأول', startPage: 2, endPage: 2 },
  { number: 2, title: 'Lesson 2 — Single Letters', arabicTitle: 'الدرس الثاني', startPage: 3, endPage: 7 },
  { number: 3, title: 'Lesson 3 — Letters in Combination', arabicTitle: 'الدرس الثالث', startPage: 8, endPage: 13 },
  { number: 4, title: 'Lesson 4 — Three Short Vowel Strokes', arabicTitle: 'الدرس الرابع', startPage: 14, endPage: 14 },
  { number: 5, title: 'Lesson 5 — Fathah (Zabar)', arabicTitle: 'الدرس الخامس', startPage: 15, endPage: 15 },
  { number: 6, title: 'Lesson 6 — Kasrah (Zer)', arabicTitle: 'الدرس السادس', startPage: 16, endPage: 16 },
  { number: 7, title: 'Lesson 7 — Dammah (Pesh)', arabicTitle: 'الدرس السابع', startPage: 17, endPage: 23 },
  { number: 8, title: 'Lesson 8 — Jazm (Sukun)', arabicTitle: 'الدرس الثامن', startPage: 24, endPage: 24 },
  { number: 9, title: 'Lesson 9 — Joined Letters with Jazm', arabicTitle: 'الدرس التاسع', startPage: 25, endPage: 32 },
  { number: 10, title: 'Lesson 10 — Full Vowels (Madd)', arabicTitle: 'الدرس العاشر', startPage: 33, endPage: 43 },
  { number: 12, title: 'Lesson 12 — Double Strokes (Tanwin)', arabicTitle: 'الدرس الثاني عشر', startPage: 44, endPage: 45 },
  { number: 13, title: 'Lesson 13 — Vertical & Inverse Strokes', arabicTitle: 'الدرس الثالث عشر', startPage: 46, endPage: 46 },
  { number: 14, title: 'Lesson 14 — Vertical Fathah', arabicTitle: 'الدرس الرابع عشر', startPage: 47, endPage: 47 },
  { number: 15, title: 'Lesson 15 — Vertical Kasrah', arabicTitle: 'الدرس الخامس عشر', startPage: 48, endPage: 48 },
  { number: 16, title: 'Lesson 16 — Inverse Dammah', arabicTitle: 'الدرس السادس عشر', startPage: 49, endPage: 49 },
  { number: 17, title: 'Lesson 17 — Soft Vowels (Leen)', arabicTitle: 'الدرس السابع عشر', startPage: 50, endPage: 50 },
  { number: 19, title: 'Lesson 19 — Blank Letters', arabicTitle: 'الدرس التاسع عشر', startPage: 51, endPage: 52 },
  { number: 20, title: 'Lesson 20 — Maddah (Prolongation)', arabicTitle: 'الدرس العشرون', startPage: 53, endPage: 54 },
  { number: 21, title: 'Lesson 21 — Shaddah (Tashdid)', arabicTitle: 'الدرس الحادي والعشرون', startPage: 55, endPage: 55 },
  { number: 22, title: 'Lesson 22 — Shaddah Exercises', arabicTitle: 'الدرس الثاني والعشرون', startPage: 56, endPage: 60 },
  { number: 23, title: 'Lesson 23 — Silent Blank Letters', arabicTitle: 'الدرس الثالث والعشرون', startPage: 61, endPage: 61 },
  { number: 24, title: 'Lesson 24 — Shaddah with Tanwin', arabicTitle: 'الدرس الرابع والعشرون', startPage: 62, endPage: 62 },
  { number: 25, title: 'Lesson 25 — Shaddah with Vertical Fathah', arabicTitle: 'الدرس الخامس والعشرون', startPage: 63, endPage: 63 },
  { number: 26, title: 'Lesson 26 — Shaddah with Vertical Kasrah', arabicTitle: 'الدرس السادس والعشرون', startPage: 64, endPage: 67 },
  { number: 28, title: 'Lesson 28 — Four Letters Combined', arabicTitle: 'الدرس الثامن والعشرون', startPage: 68, endPage: 68 },
  { number: 29, title: 'Lesson 29 — Tanwin before Shaddah', arabicTitle: 'الدرس التاسع والعشرون', startPage: 69, endPage: 71 },
  { number: 30, title: 'Lesson 30 — Five Letters Combined', arabicTitle: 'الدرس الثلاثون', startPage: 72, endPage: 72 },
  { number: 32, title: 'Lesson 32 — Idgham', arabicTitle: 'الدرس الثاني والثلاثون', startPage: 73, endPage: 75 },
  { number: 33, title: 'Lesson 33 — Reflex & Blending Maddah', arabicTitle: 'الدرس الثالث والثلاثون', startPage: 76, endPage: 77 },
  { number: 34, title: 'Lesson 34 — Muqatta‘at', arabicTitle: 'الدرس الرابع والثلاثون', startPage: 78, endPage: 78 },
  { number: 35, title: 'Lesson 35 — Noon Qutni', arabicTitle: 'الدرس الخامس والثلاثون', startPage: 79, endPage: 79 },
  { number: 36, title: 'Lesson 36 — Small Meem', arabicTitle: 'الدرس السادس والثلاثون', startPage: 80, endPage: 80 },
  { number: 37, title: 'Lesson 37 — Wuquf (Stops)', arabicTitle: 'الدرس السابع والثلاثون', startPage: 81, endPage: 87 },
  { number: 39, title: 'Lesson 39 — Small Seen or Noon', arabicTitle: 'الدرس التاسع والثلاثون', startPage: 88, endPage: 88 },
  { number: 40, title: 'Lesson 40 — Alif Za’idah', arabicTitle: 'الدرس الأربعون', startPage: 89, endPage: 89 },
]

export function clampYassarnalPage(page: number): number {
  if (!Number.isFinite(page)) return 1
  return Math.max(1, Math.min(TOTAL_YASSARNAL_PAGES, Math.round(page)))
}

export function getYassarnalSpreadPages(page: number): { rightPage: number; leftPage: number } {
  const safe = clampYassarnalPage(page)
  const rightPage = safe % 2 === 1 ? safe : safe - 1
  return {
    rightPage,
    leftPage: Math.min(TOTAL_YASSARNAL_PAGES, rightPage + 1),
  }
}

/**
 * Optional per-page audio map provided by the user (e.g. { 1: '/yassarnal/audio/page-001.mp3' }).
 * Pages without an entry hide the Listen button automatically.
 */
export const YASSARNAL_PAGE_AUDIO: Record<number, string> = {}

export function getLessonForYassarnalPage(page: number): YassarnalLessonEntry {
  const safe = clampYassarnalPage(page)
  let current = YASSARNAL_LESSONS[0]
  for (const lesson of YASSARNAL_LESSONS) {
    if (lesson.startPage <= safe) {
      current = lesson
    } else {
      break
    }
  }
  return current
}

export function getYassarnalImageUrl(page: number): string {
  const pad = String(clampYassarnalPage(page)).padStart(3, '0')
  return `/yassarnal/pages/page-${pad}.png`
}

export function toArabicDigits(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']
  return String(num)
    .split('')
    .map((ch) => digits[Number(ch)] ?? ch)
    .join('')
}
