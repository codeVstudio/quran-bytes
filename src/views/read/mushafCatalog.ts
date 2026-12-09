export interface MushafSurahEntry {
  number: number
  englishName: string
  arabicName: string
  englishNameTranslation: string
  revelationType: 'Meccan' | 'Medinan'
  numberOfAyahs: number
  startPage: number
  endPage: number
}

export interface MushafJuzEntry {
  number: number
  arabicName: string
  startRef: string
  startPage: number
}

export const TOTAL_MUSHAF_PAGES = 604
export const MUSHAF_PAGE_ASPECT = 1260 / 2038

export const MUSHAF_JUZS: MushafJuzEntry[] = [
  { number: 1, arabicName: 'الجزء الأول', startRef: '1:1', startPage: 1 },
  { number: 2, arabicName: 'الجزء الثاني', startRef: '2:142', startPage: 22 },
  { number: 3, arabicName: 'الجزء الثالث', startRef: '2:253', startPage: 42 },
  { number: 4, arabicName: 'الجزء الرابع', startRef: '3:93', startPage: 62 },
  { number: 5, arabicName: 'الجزء الخامس', startRef: '4:24', startPage: 82 },
  { number: 6, arabicName: 'الجزء السادس', startRef: '4:148', startPage: 102 },
  { number: 7, arabicName: 'الجزء السابع', startRef: '5:82', startPage: 121 },
  { number: 8, arabicName: 'الجزء الثامن', startRef: '6:111', startPage: 142 },
  { number: 9, arabicName: 'الجزء التاسع', startRef: '7:88', startPage: 162 },
  { number: 10, arabicName: 'الجزء العاشر', startRef: '8:41', startPage: 182 },
  { number: 11, arabicName: 'الجزء الحادي عشر', startRef: '9:93', startPage: 201 },
  { number: 12, arabicName: 'الجزء الثاني عشر', startRef: '11:6', startPage: 222 },
  { number: 13, arabicName: 'الجزء الثالث عشر', startRef: '12:53', startPage: 242 },
  { number: 14, arabicName: 'الجزء الرابع عشر', startRef: '15:1', startPage: 262 },
  { number: 15, arabicName: 'الجزء الخامس عشر', startRef: '17:1', startPage: 282 },
  { number: 16, arabicName: 'الجزء السادس عشر', startRef: '18:75', startPage: 302 },
  { number: 17, arabicName: 'الجزء السابع عشر', startRef: '21:1', startPage: 322 },
  { number: 18, arabicName: 'الجزء الثامن عشر', startRef: '23:1', startPage: 342 },
  { number: 19, arabicName: 'الجزء التاسع عشر', startRef: '25:21', startPage: 362 },
  { number: 20, arabicName: 'الجزء العشرون', startRef: '27:56', startPage: 382 },
  { number: 21, arabicName: 'الجزء الحادي والعشرون', startRef: '29:46', startPage: 402 },
  { number: 22, arabicName: 'الجزء الثاني والعشرون', startRef: '33:31', startPage: 422 },
  { number: 23, arabicName: 'الجزء الثالث والعشرون', startRef: '36:28', startPage: 442 },
  { number: 24, arabicName: 'الجزء الرابع والعشرون', startRef: '39:32', startPage: 462 },
  { number: 25, arabicName: 'الجزء الخامس والعشرون', startRef: '41:47', startPage: 482 },
  { number: 26, arabicName: 'الجزء السادس والعشرون', startRef: '46:1', startPage: 502 },
  { number: 27, arabicName: 'الجزء السابع والعشرون', startRef: '51:31', startPage: 522 },
  { number: 28, arabicName: 'الجزء الثامن والعشرون', startRef: '58:1', startPage: 542 },
  { number: 29, arabicName: 'الجزء التاسع والعشرون', startRef: '67:1', startPage: 562 },
  { number: 30, arabicName: 'الجزء الثلاثون', startRef: '78:1', startPage: 582 },
]

export const MUSHAF_SURAHS: MushafSurahEntry[] = [
  { number: 1, englishName: 'Al-Fatihah', arabicName: 'الفاتحة', englishNameTranslation: 'The Opener', revelationType: 'Meccan', numberOfAyahs: 7, startPage: 1, endPage: 1 },
  { number: 2, englishName: 'Al-Baqarah', arabicName: 'البقرة', englishNameTranslation: 'The Cow', revelationType: 'Medinan', numberOfAyahs: 286, startPage: 2, endPage: 49 },
  { number: 3, englishName: "Ali 'Imran", arabicName: 'آل عمران', englishNameTranslation: 'Family of Imran', revelationType: 'Medinan', numberOfAyahs: 200, startPage: 50, endPage: 76 },
  { number: 4, englishName: 'An-Nisa', arabicName: 'النساء', englishNameTranslation: 'The Women', revelationType: 'Medinan', numberOfAyahs: 176, startPage: 77, endPage: 106 },
  { number: 5, englishName: "Al-Ma'idah", arabicName: 'المائدة', englishNameTranslation: 'The Table Spread', revelationType: 'Medinan', numberOfAyahs: 120, startPage: 106, endPage: 127 },
  { number: 6, englishName: "Al-An'am", arabicName: 'الأنعام', englishNameTranslation: 'The Cattle', revelationType: 'Meccan', numberOfAyahs: 165, startPage: 128, endPage: 150 },
  { number: 7, englishName: "Al-A'raf", arabicName: 'الأعراف', englishNameTranslation: 'The Heights', revelationType: 'Meccan', numberOfAyahs: 206, startPage: 151, endPage: 176 },
  { number: 8, englishName: 'Al-Anfal', arabicName: 'الأنفال', englishNameTranslation: 'The Spoils of War', revelationType: 'Medinan', numberOfAyahs: 75, startPage: 177, endPage: 186 },
  { number: 9, englishName: 'At-Tawbah', arabicName: 'التوبة', englishNameTranslation: 'The Repentance', revelationType: 'Medinan', numberOfAyahs: 129, startPage: 187, endPage: 207 },
  { number: 10, englishName: 'Yunus', arabicName: 'يونس', englishNameTranslation: 'Jonah', revelationType: 'Meccan', numberOfAyahs: 109, startPage: 208, endPage: 221 },
  { number: 11, englishName: 'Hud', arabicName: 'هود', englishNameTranslation: 'Hud', revelationType: 'Meccan', numberOfAyahs: 123, startPage: 221, endPage: 235 },
  { number: 12, englishName: 'Yusuf', arabicName: 'يوسف', englishNameTranslation: 'Joseph', revelationType: 'Meccan', numberOfAyahs: 111, startPage: 235, endPage: 248 },
  { number: 13, englishName: "Ar-Ra'd", arabicName: 'الرعد', englishNameTranslation: 'The Thunder', revelationType: 'Medinan', numberOfAyahs: 43, startPage: 249, endPage: 255 },
  { number: 14, englishName: 'Ibrahim', arabicName: 'ابراهيم', englishNameTranslation: 'Abraham', revelationType: 'Meccan', numberOfAyahs: 52, startPage: 255, endPage: 261 },
  { number: 15, englishName: 'Al-Hijr', arabicName: 'الحجر', englishNameTranslation: 'The Rocky Tract', revelationType: 'Meccan', numberOfAyahs: 99, startPage: 262, endPage: 267 },
  { number: 16, englishName: 'An-Nahl', arabicName: 'النحل', englishNameTranslation: 'The Bee', revelationType: 'Meccan', numberOfAyahs: 128, startPage: 267, endPage: 281 },
  { number: 17, englishName: 'Al-Isra', arabicName: 'الإسراء', englishNameTranslation: 'The Night Journey', revelationType: 'Meccan', numberOfAyahs: 111, startPage: 282, endPage: 293 },
  { number: 18, englishName: 'Al-Kahf', arabicName: 'الكهف', englishNameTranslation: 'The Cave', revelationType: 'Meccan', numberOfAyahs: 110, startPage: 293, endPage: 304 },
  { number: 19, englishName: 'Maryam', arabicName: 'مريم', englishNameTranslation: 'Mary', revelationType: 'Meccan', numberOfAyahs: 98, startPage: 305, endPage: 312 },
  { number: 20, englishName: 'Taha', arabicName: 'طه', englishNameTranslation: 'Ta-Ha', revelationType: 'Meccan', numberOfAyahs: 135, startPage: 312, endPage: 321 },
  { number: 21, englishName: 'Al-Anbya', arabicName: 'الأنبياء', englishNameTranslation: 'The Prophets', revelationType: 'Meccan', numberOfAyahs: 112, startPage: 322, endPage: 331 },
  { number: 22, englishName: 'Al-Hajj', arabicName: 'الحج', englishNameTranslation: 'The Pilgrimage', revelationType: 'Medinan', numberOfAyahs: 78, startPage: 332, endPage: 341 },
  { number: 23, englishName: "Al-Mu'minun", arabicName: 'المؤمنون', englishNameTranslation: 'The Believers', revelationType: 'Meccan', numberOfAyahs: 118, startPage: 342, endPage: 349 },
  { number: 24, englishName: 'An-Nur', arabicName: 'النور', englishNameTranslation: 'The Light', revelationType: 'Medinan', numberOfAyahs: 64, startPage: 350, endPage: 359 },
  { number: 25, englishName: 'Al-Furqan', arabicName: 'الفرقان', englishNameTranslation: 'The Criterion', revelationType: 'Meccan', numberOfAyahs: 77, startPage: 359, endPage: 366 },
  { number: 26, englishName: "Ash-Shu'ara", arabicName: 'الشعراء', englishNameTranslation: 'The Poets', revelationType: 'Meccan', numberOfAyahs: 227, startPage: 367, endPage: 376 },
  { number: 27, englishName: 'An-Naml', arabicName: 'النمل', englishNameTranslation: 'The Ant', revelationType: 'Meccan', numberOfAyahs: 93, startPage: 377, endPage: 385 },
  { number: 28, englishName: 'Al-Qasas', arabicName: 'القصص', englishNameTranslation: 'The Stories', revelationType: 'Meccan', numberOfAyahs: 88, startPage: 385, endPage: 396 },
  { number: 29, englishName: "Al-'Ankabut", arabicName: 'العنكبوت', englishNameTranslation: 'The Spider', revelationType: 'Meccan', numberOfAyahs: 69, startPage: 396, endPage: 404 },
  { number: 30, englishName: 'Ar-Rum', arabicName: 'الروم', englishNameTranslation: 'The Romans', revelationType: 'Meccan', numberOfAyahs: 60, startPage: 404, endPage: 410 },
  { number: 31, englishName: 'Luqman', arabicName: 'لقمان', englishNameTranslation: 'Luqman', revelationType: 'Meccan', numberOfAyahs: 34, startPage: 411, endPage: 414 },
  { number: 32, englishName: 'As-Sajdah', arabicName: 'السجدة', englishNameTranslation: 'The Prostration', revelationType: 'Meccan', numberOfAyahs: 30, startPage: 415, endPage: 417 },
  { number: 33, englishName: 'Al-Ahzab', arabicName: 'الأحزاب', englishNameTranslation: 'The Combined Forces', revelationType: 'Medinan', numberOfAyahs: 73, startPage: 418, endPage: 427 },
  { number: 34, englishName: 'Saba', arabicName: 'سبإ', englishNameTranslation: 'Sheba', revelationType: 'Meccan', numberOfAyahs: 54, startPage: 428, endPage: 434 },
  { number: 35, englishName: 'Fatir', arabicName: 'فاطر', englishNameTranslation: 'Originator', revelationType: 'Meccan', numberOfAyahs: 45, startPage: 434, endPage: 440 },
  { number: 36, englishName: 'Ya-Sin', arabicName: 'يس', englishNameTranslation: 'Ya Sin', revelationType: 'Meccan', numberOfAyahs: 83, startPage: 440, endPage: 445 },
  { number: 37, englishName: 'As-Saffat', arabicName: 'الصافات', englishNameTranslation: 'Those who set the Ranks', revelationType: 'Meccan', numberOfAyahs: 182, startPage: 446, endPage: 452 },
  { number: 38, englishName: 'Sad', arabicName: 'ص', englishNameTranslation: 'The Letter "Saad"', revelationType: 'Meccan', numberOfAyahs: 88, startPage: 453, endPage: 458 },
  { number: 39, englishName: 'Az-Zumar', arabicName: 'الزمر', englishNameTranslation: 'The Troops', revelationType: 'Meccan', numberOfAyahs: 75, startPage: 458, endPage: 467 },
  { number: 40, englishName: 'Ghafir', arabicName: 'غافر', englishNameTranslation: 'The Forgiver', revelationType: 'Meccan', numberOfAyahs: 85, startPage: 467, endPage: 476 },
  { number: 41, englishName: 'Fussilat', arabicName: 'فصلت', englishNameTranslation: 'Explained in Detail', revelationType: 'Meccan', numberOfAyahs: 54, startPage: 477, endPage: 482 },
  { number: 42, englishName: 'Ash-Shuraa', arabicName: 'الشورى', englishNameTranslation: 'The Consultation', revelationType: 'Meccan', numberOfAyahs: 53, startPage: 483, endPage: 489 },
  { number: 43, englishName: 'Az-Zukhruf', arabicName: 'الزخرف', englishNameTranslation: 'The Ornaments of Gold', revelationType: 'Meccan', numberOfAyahs: 89, startPage: 489, endPage: 495 },
  { number: 44, englishName: 'Ad-Dukhan', arabicName: 'الدخان', englishNameTranslation: 'The Smoke', revelationType: 'Meccan', numberOfAyahs: 59, startPage: 496, endPage: 498 },
  { number: 45, englishName: 'Al-Jathiyah', arabicName: 'الجاثية', englishNameTranslation: 'The Crouching', revelationType: 'Meccan', numberOfAyahs: 37, startPage: 499, endPage: 502 },
  { number: 46, englishName: 'Al-Ahqaf', arabicName: 'الأحقاف', englishNameTranslation: 'The Wind-Curved Sandhills', revelationType: 'Meccan', numberOfAyahs: 35, startPage: 502, endPage: 506 },
  { number: 47, englishName: 'Muhammad', arabicName: 'محمد', englishNameTranslation: 'Muhammad', revelationType: 'Medinan', numberOfAyahs: 38, startPage: 507, endPage: 510 },
  { number: 48, englishName: 'Al-Fath', arabicName: 'الفتح', englishNameTranslation: 'The Victory', revelationType: 'Medinan', numberOfAyahs: 29, startPage: 511, endPage: 515 },
  { number: 49, englishName: 'Al-Hujurat', arabicName: 'الحجرات', englishNameTranslation: 'The Rooms', revelationType: 'Medinan', numberOfAyahs: 18, startPage: 515, endPage: 517 },
  { number: 50, englishName: 'Qaf', arabicName: 'ق', englishNameTranslation: 'The Letter "Qaf"', revelationType: 'Meccan', numberOfAyahs: 45, startPage: 518, endPage: 520 },
  { number: 51, englishName: 'Adh-Dhariyat', arabicName: 'الذاريات', englishNameTranslation: 'The Winnowing Winds', revelationType: 'Meccan', numberOfAyahs: 60, startPage: 520, endPage: 523 },
  { number: 52, englishName: 'At-Tur', arabicName: 'الطور', englishNameTranslation: 'The Mount', revelationType: 'Meccan', numberOfAyahs: 49, startPage: 523, endPage: 525 },
  { number: 53, englishName: 'An-Najm', arabicName: 'النجم', englishNameTranslation: 'The Star', revelationType: 'Meccan', numberOfAyahs: 62, startPage: 526, endPage: 528 },
  { number: 54, englishName: 'Al-Qamar', arabicName: 'القمر', englishNameTranslation: 'The Moon', revelationType: 'Meccan', numberOfAyahs: 55, startPage: 528, endPage: 531 },
  { number: 55, englishName: 'Ar-Rahman', arabicName: 'الرحمن', englishNameTranslation: 'The Beneficent', revelationType: 'Medinan', numberOfAyahs: 78, startPage: 531, endPage: 534 },
  { number: 56, englishName: "Al-Waqi'ah", arabicName: 'الواقعة', englishNameTranslation: 'The Inevitable', revelationType: 'Meccan', numberOfAyahs: 96, startPage: 534, endPage: 537 },
  { number: 57, englishName: 'Al-Hadid', arabicName: 'الحديد', englishNameTranslation: 'The Iron', revelationType: 'Medinan', numberOfAyahs: 29, startPage: 537, endPage: 541 },
  { number: 58, englishName: 'Al-Mujadila', arabicName: 'المجادلة', englishNameTranslation: 'The Pleading Woman', revelationType: 'Medinan', numberOfAyahs: 22, startPage: 542, endPage: 545 },
  { number: 59, englishName: 'Al-Hashr', arabicName: 'الحشر', englishNameTranslation: 'The Exile', revelationType: 'Medinan', numberOfAyahs: 24, startPage: 545, endPage: 548 },
  { number: 60, englishName: 'Al-Mumtahanah', arabicName: 'الممتحنة', englishNameTranslation: 'She that is to be examined', revelationType: 'Medinan', numberOfAyahs: 13, startPage: 549, endPage: 551 },
  { number: 61, englishName: 'As-Saf', arabicName: 'الصف', englishNameTranslation: 'The Ranks', revelationType: 'Medinan', numberOfAyahs: 14, startPage: 551, endPage: 552 },
  { number: 62, englishName: "Al-Jumu'ah", arabicName: 'الجمعة', englishNameTranslation: 'The Congregation, Friday', revelationType: 'Medinan', numberOfAyahs: 11, startPage: 553, endPage: 554 },
  { number: 63, englishName: 'Al-Munafiqun', arabicName: 'المنافقون', englishNameTranslation: 'The Hypocrites', revelationType: 'Medinan', numberOfAyahs: 11, startPage: 554, endPage: 555 },
  { number: 64, englishName: 'At-Taghabun', arabicName: 'التغابن', englishNameTranslation: 'The Mutual Disillusion', revelationType: 'Medinan', numberOfAyahs: 18, startPage: 556, endPage: 557 },
  { number: 65, englishName: 'At-Talaq', arabicName: 'الطلاق', englishNameTranslation: 'The Divorce', revelationType: 'Medinan', numberOfAyahs: 12, startPage: 558, endPage: 559 },
  { number: 66, englishName: 'At-Tahrim', arabicName: 'التحريم', englishNameTranslation: 'The Prohibition', revelationType: 'Medinan', numberOfAyahs: 12, startPage: 560, endPage: 561 },
  { number: 67, englishName: 'Al-Mulk', arabicName: 'الملك', englishNameTranslation: 'The Sovereignty', revelationType: 'Meccan', numberOfAyahs: 30, startPage: 562, endPage: 564 },
  { number: 68, englishName: 'Al-Qalam', arabicName: 'القلم', englishNameTranslation: 'The Pen', revelationType: 'Meccan', numberOfAyahs: 52, startPage: 564, endPage: 566 },
  { number: 69, englishName: 'Al-Haqqah', arabicName: 'الحاقة', englishNameTranslation: 'The Reality', revelationType: 'Meccan', numberOfAyahs: 52, startPage: 566, endPage: 568 },
  { number: 70, englishName: "Al-Ma'arij", arabicName: 'المعارج', englishNameTranslation: 'The Ascending Stairways', revelationType: 'Meccan', numberOfAyahs: 44, startPage: 568, endPage: 570 },
  { number: 71, englishName: 'Nuh', arabicName: 'نوح', englishNameTranslation: 'Noah', revelationType: 'Meccan', numberOfAyahs: 28, startPage: 570, endPage: 571 },
  { number: 72, englishName: 'Al-Jinn', arabicName: 'الجن', englishNameTranslation: 'The Jinn', revelationType: 'Meccan', numberOfAyahs: 28, startPage: 572, endPage: 573 },
  { number: 73, englishName: 'Al-Muzzammil', arabicName: 'المزمل', englishNameTranslation: 'The Enshrouded One', revelationType: 'Meccan', numberOfAyahs: 20, startPage: 574, endPage: 575 },
  { number: 74, englishName: 'Al-Muddaththir', arabicName: 'المدثر', englishNameTranslation: 'The Cloaked One', revelationType: 'Meccan', numberOfAyahs: 56, startPage: 575, endPage: 577 },
  { number: 75, englishName: 'Al-Qiyamah', arabicName: 'القيامة', englishNameTranslation: 'The Resurrection', revelationType: 'Meccan', numberOfAyahs: 40, startPage: 577, endPage: 578 },
  { number: 76, englishName: 'Al-Insan', arabicName: 'الانسان', englishNameTranslation: 'The Man', revelationType: 'Medinan', numberOfAyahs: 31, startPage: 578, endPage: 580 },
  { number: 77, englishName: 'Al-Mursalat', arabicName: 'المرسلات', englishNameTranslation: 'The Emissaries', revelationType: 'Meccan', numberOfAyahs: 50, startPage: 580, endPage: 581 },
  { number: 78, englishName: 'An-Naba', arabicName: 'النبإ', englishNameTranslation: 'The Tidings', revelationType: 'Meccan', numberOfAyahs: 40, startPage: 582, endPage: 583 },
  { number: 79, englishName: "An-Nazi'at", arabicName: 'النازعات', englishNameTranslation: 'Those who drag forth', revelationType: 'Meccan', numberOfAyahs: 46, startPage: 583, endPage: 584 },
  { number: 80, englishName: "'Abasa", arabicName: 'عبس', englishNameTranslation: 'He Frowned', revelationType: 'Meccan', numberOfAyahs: 42, startPage: 585, endPage: 585 },
  { number: 81, englishName: 'At-Takwir', arabicName: 'التكوير', englishNameTranslation: 'The Overthrowing', revelationType: 'Meccan', numberOfAyahs: 29, startPage: 586, endPage: 586 },
  { number: 82, englishName: 'Al-Infitar', arabicName: 'الإنفطار', englishNameTranslation: 'The Cleaving', revelationType: 'Meccan', numberOfAyahs: 19, startPage: 587, endPage: 587 },
  { number: 83, englishName: 'Al-Mutaffifin', arabicName: 'المطففين', englishNameTranslation: 'The Defrauding', revelationType: 'Meccan', numberOfAyahs: 36, startPage: 587, endPage: 589 },
  { number: 84, englishName: 'Al-Inshiqaq', arabicName: 'الإنشقاق', englishNameTranslation: 'The Sundering', revelationType: 'Meccan', numberOfAyahs: 25, startPage: 589, endPage: 589 },
  { number: 85, englishName: 'Al-Buruj', arabicName: 'البروج', englishNameTranslation: 'The Mansions of the Stars', revelationType: 'Meccan', numberOfAyahs: 22, startPage: 590, endPage: 590 },
  { number: 86, englishName: 'At-Tariq', arabicName: 'الطارق', englishNameTranslation: 'The Nightcommer', revelationType: 'Meccan', numberOfAyahs: 17, startPage: 591, endPage: 591 },
  { number: 87, englishName: "Al-A'la", arabicName: 'الأعلى', englishNameTranslation: 'The Most High', revelationType: 'Meccan', numberOfAyahs: 19, startPage: 591, endPage: 592 },
  { number: 88, englishName: 'Al-Ghashiyah', arabicName: 'الغاشية', englishNameTranslation: 'The Overwhelming', revelationType: 'Meccan', numberOfAyahs: 26, startPage: 592, endPage: 592 },
  { number: 89, englishName: 'Al-Fajr', arabicName: 'الفجر', englishNameTranslation: 'The Dawn', revelationType: 'Meccan', numberOfAyahs: 30, startPage: 593, endPage: 594 },
  { number: 90, englishName: 'Al-Balad', arabicName: 'البلد', englishNameTranslation: 'The City', revelationType: 'Meccan', numberOfAyahs: 20, startPage: 594, endPage: 594 },
  { number: 91, englishName: 'Ash-Shams', arabicName: 'الشمس', englishNameTranslation: 'The Sun', revelationType: 'Meccan', numberOfAyahs: 15, startPage: 595, endPage: 595 },
  { number: 92, englishName: 'Al-Layl', arabicName: 'الليل', englishNameTranslation: 'The Night', revelationType: 'Meccan', numberOfAyahs: 21, startPage: 595, endPage: 596 },
  { number: 93, englishName: 'Ad-Duhaa', arabicName: 'الضحى', englishNameTranslation: 'The Morning Hours', revelationType: 'Meccan', numberOfAyahs: 11, startPage: 596, endPage: 596 },
  { number: 94, englishName: 'Ash-Sharh', arabicName: 'الشرح', englishNameTranslation: 'The Relief', revelationType: 'Meccan', numberOfAyahs: 8, startPage: 596, endPage: 596 },
  { number: 95, englishName: 'At-Tin', arabicName: 'التين', englishNameTranslation: 'The Fig', revelationType: 'Meccan', numberOfAyahs: 8, startPage: 597, endPage: 597 },
  { number: 96, englishName: "Al-'Alaq", arabicName: 'العلق', englishNameTranslation: 'The Clot', revelationType: 'Meccan', numberOfAyahs: 19, startPage: 597, endPage: 597 },
  { number: 97, englishName: 'Al-Qadr', arabicName: 'القدر', englishNameTranslation: 'The Power', revelationType: 'Meccan', numberOfAyahs: 5, startPage: 598, endPage: 598 },
  { number: 98, englishName: 'Al-Bayyinah', arabicName: 'البينة', englishNameTranslation: 'The Clear Proof', revelationType: 'Medinan', numberOfAyahs: 8, startPage: 598, endPage: 599 },
  { number: 99, englishName: 'Az-Zalzalah', arabicName: 'الزلزلة', englishNameTranslation: 'The Earthquake', revelationType: 'Medinan', numberOfAyahs: 8, startPage: 599, endPage: 599 },
  { number: 100, englishName: "Al-'Adiyat", arabicName: 'العاديات', englishNameTranslation: 'The Courser', revelationType: 'Meccan', numberOfAyahs: 11, startPage: 599, endPage: 600 },
  { number: 101, englishName: "Al-Qari'ah", arabicName: 'القارعة', englishNameTranslation: 'The Calamity', revelationType: 'Meccan', numberOfAyahs: 11, startPage: 600, endPage: 600 },
  { number: 102, englishName: 'At-Takathur', arabicName: 'التكاثر', englishNameTranslation: 'The Rivalry in world increase', revelationType: 'Meccan', numberOfAyahs: 8, startPage: 600, endPage: 600 },
  { number: 103, englishName: "Al-'Asr", arabicName: 'العصر', englishNameTranslation: 'The Declining Day', revelationType: 'Meccan', numberOfAyahs: 3, startPage: 601, endPage: 601 },
  { number: 104, englishName: 'Al-Humazah', arabicName: 'الهمزة', englishNameTranslation: 'The Traducer', revelationType: 'Meccan', numberOfAyahs: 9, startPage: 601, endPage: 601 },
  { number: 105, englishName: 'Al-Fil', arabicName: 'الفيل', englishNameTranslation: 'The Elephant', revelationType: 'Meccan', numberOfAyahs: 5, startPage: 601, endPage: 601 },
  { number: 106, englishName: 'Quraysh', arabicName: 'قريش', englishNameTranslation: 'Quraysh', revelationType: 'Meccan', numberOfAyahs: 4, startPage: 602, endPage: 602 },
  { number: 107, englishName: "Al-Ma'un", arabicName: 'الماعون', englishNameTranslation: 'The Small kindnesses', revelationType: 'Meccan', numberOfAyahs: 7, startPage: 602, endPage: 602 },
  { number: 108, englishName: 'Al-Kawthar', arabicName: 'الكوثر', englishNameTranslation: 'The Abundance', revelationType: 'Meccan', numberOfAyahs: 3, startPage: 602, endPage: 602 },
  { number: 109, englishName: 'Al-Kafirun', arabicName: 'الكافرون', englishNameTranslation: 'The Disbelievers', revelationType: 'Meccan', numberOfAyahs: 6, startPage: 603, endPage: 603 },
  { number: 110, englishName: 'An-Nasr', arabicName: 'النصر', englishNameTranslation: 'The Divine Support', revelationType: 'Medinan', numberOfAyahs: 3, startPage: 603, endPage: 603 },
  { number: 111, englishName: 'Al-Masad', arabicName: 'المسد', englishNameTranslation: 'The Palm Fiber', revelationType: 'Meccan', numberOfAyahs: 5, startPage: 603, endPage: 603 },
  { number: 112, englishName: 'Al-Ikhlas', arabicName: 'الإخلاص', englishNameTranslation: 'The Sincerity', revelationType: 'Meccan', numberOfAyahs: 4, startPage: 604, endPage: 604 },
  { number: 113, englishName: 'Al-Falaq', arabicName: 'الفلق', englishNameTranslation: 'The Daybreak', revelationType: 'Meccan', numberOfAyahs: 5, startPage: 604, endPage: 604 },
  { number: 114, englishName: 'An-Nas', arabicName: 'الناس', englishNameTranslation: 'Mankind', revelationType: 'Meccan', numberOfAyahs: 6, startPage: 604, endPage: 604 },
]

export function clampMushafPage(page: number): number {
  if (!Number.isFinite(page)) return 1
  return Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, Math.round(page)))
}

/**
 * In authentic RTL Madinah Mushaf two-page spreads:
 * - Odd pages (1, 3, 5, ... 603) sit on the RIGHT side (read first)
 * - Even pages (2, 4, 6, ... 604) sit on the LEFT side (read second)
 */
export function getSpreadPages(page: number): { rightPage: number; leftPage: number } {
  const safe = clampMushafPage(page)
  const rightPage = safe % 2 === 1 ? safe : safe - 1
  return {
    rightPage,
    leftPage: Math.min(TOTAL_MUSHAF_PAGES, rightPage + 1),
  }
}

export function getJuzForPage(page: number): MushafJuzEntry {
  const safe = clampMushafPage(page)
  let current = MUSHAF_JUZS[0]
  for (const juz of MUSHAF_JUZS) {
    if (juz.startPage <= safe) {
      current = juz
    } else {
      break
    }
  }
  return current
}

export function getSurahsOnPage(page: number): MushafSurahEntry[] {
  const safe = clampMushafPage(page)
  return MUSHAF_SURAHS.filter((s) => safe >= s.startPage && safe <= s.endPage)
}

export function getPrimarySurahForPage(page: number): MushafSurahEntry {
  const list = getSurahsOnPage(page)
  return list[list.length - 1] ?? MUSHAF_SURAHS[0]
}

export function getSurahByNumber(surahNumber: number): MushafSurahEntry {
  return MUSHAF_SURAHS.find((s) => s.number === surahNumber) ?? MUSHAF_SURAHS[0]
}

export function toArabicDigits(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']
  return String(num)
    .split('')
    .map((ch) => digits[Number(ch)] ?? ch)
    .join('')
}

export function getMushafImageUrl(page: number): string {
  const pad = String(clampMushafPage(page)).padStart(3, '0')
  return `https://files.quran.app/hafs/madani/width_1260/page${pad}.png`
}

export function getMushafFallbackImageUrl(page: number): string {
  const pad = String(clampMushafPage(page)).padStart(3, '0')
  return `https://cdn.jsdelivr.net/gh/GovarJabbar/Quran-PNG@master/${pad}.png`
}
