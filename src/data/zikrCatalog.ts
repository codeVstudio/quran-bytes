import { ADHKAR_CATALOG } from './adhkarCatalog'

export type ZikrTopic =
  | 'After-Prayer Tasbih (33 / 33 / 34)'
  | 'Tasbih & Tahmid'
  | 'Tahlil & Takbir'
  | 'Istighfar'
  | 'Comprehensive Dhikr'
  | 'Daily Life Zikr'
  | 'Protection Zikr'
  | 'Prayer-related Zikr'
  | 'Numeric & Powerful Zikr'
  | 'Everyday Adhkar'
  | 'Masjid & Adhan Adhkar'
  | 'Salah Adhkar'
  | 'Morning & Evening Adhkar'
  | 'Sleep & Night Adhkar'
  | 'Weather & Nature Adhkar'
  | 'Food & Daily Activities'
  | 'Travel Adhkar'
  | 'Social & Gathering Adhkar'
  | 'Special Occasions & Protection'
  | 'Illness & Healing'
  | 'Calamity & Resilience'
  | 'Guidance & Special Prayers'

export interface ZikrEntry {
  id: string
  topic: ZikrTopic
  title: string
  arabic: string
  transliteration: string
  translation: string
  source: string
  sourceUrl?: string
  authenticity: string
  recommendedCount?: number
  note?: string
}

export const ZIKR_TOPICS: Array<'All' | ZikrTopic> = [
  'All',
  'After-Prayer Tasbih (33 / 33 / 34)',
  'Everyday Adhkar',
  'Masjid & Adhan Adhkar',
  'Salah Adhkar',
  'Morning & Evening Adhkar',
  'Sleep & Night Adhkar',
  'Weather & Nature Adhkar',
  'Food & Daily Activities',
  'Travel Adhkar',
  'Social & Gathering Adhkar',
  'Special Occasions & Protection',
  'Illness & Healing',
  'Calamity & Resilience',
  'Guidance & Special Prayers',
  'Tasbih & Tahmid',
  'Tahlil & Takbir',
  'Istighfar',
  'Comprehensive Dhikr',
  'Daily Life Zikr',
  'Protection Zikr',
  'Prayer-related Zikr',
  'Numeric & Powerful Zikr',
]

export const ZIKR_CATALOG: ZikrEntry[] = [
  {
    "id": "zikr-after-prayer-subhanallah",
    "topic": "After-Prayer Tasbih (33 / 33 / 34)",
    "title": "SubhanAllah (33× After Prayer)",
    "arabic": "سُبْحَانَ اللَّهِ",
    "transliteration": "SubhanAllah (33×).",
    "translation": "“Glory be to Allah.” Recite 33 times after every prescribed prayer.",
    "source": "Sahih Muslim 597",
    "authenticity": "Sahih Muslim",
    "recommendedCount": 33,
    "sourceUrl": "https://sunnah.com/muslim:597"
  },
  {
    "id": "zikr-after-prayer-alhamdulillah",
    "topic": "After-Prayer Tasbih (33 / 33 / 34)",
    "title": "Alhamdulillah (33× After Prayer)",
    "arabic": "الْحَمْدُ لِلَّهِ",
    "transliteration": "Alhamdulillah (33×).",
    "translation": "“All praise is due to Allah.” Recite 33 times after every prescribed prayer.",
    "source": "Sahih Muslim 597",
    "authenticity": "Sahih Muslim",
    "recommendedCount": 33,
    "sourceUrl": "https://sunnah.com/muslim:597"
  },
  {
    "id": "zikr-after-prayer-allahuakbar",
    "topic": "After-Prayer Tasbih (33 / 33 / 34)",
    "title": "Allahu Akbar (34× After Prayer)",
    "arabic": "اللَّهُ أَكْبَرُ",
    "transliteration": "Allahu Akbar (34×).",
    "translation": "“Allah is the Greatest.” Recite 34 times after every prescribed prayer (completing 100).",
    "source": "Sahih Muslim 597",
    "authenticity": "Sahih Muslim",
    "recommendedCount": 34,
    "sourceUrl": "https://sunnah.com/muslim:597"
  },
  {
    "id": "zikr-subhanallahi-wa-bihamdihi-100",
    "topic": "Tasbih & Tahmid",
    "title": "SubhanAllahi wa Bihamdihi (100× Morning & Evening)",
    "arabic": "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
    "transliteration": "SubhanAllahi wa bihamdihi.",
    "translation": "“Glory be to Allah and praise be to Him. Whoever says this one hundred times in the morning and evening, none will come on the Day of Resurrection with anything better than what he has brought, except one who said the like of it or more.”",
    "source": "Sahih al-Bukhari 6405; Sahih Muslim 2692",
    "authenticity": "Muttafaqun ‘Alayh (Agreed Upon)",
    "recommendedCount": 100,
    "sourceUrl": "https://sunnah.com/bukhari:6405"
  },
  {
    "id": "zikr-two-beloved-phrases",
    "topic": "Tasbih & Tahmid",
    "title": "Two Phrases Light on the Tongue, Heavy on the Scales",
    "arabic": "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ",
    "transliteration": "SubhanAllahi wa bihamdihi, SubhanAllahil-Azim.",
    "translation": "“Glory be to Allah and praise be to Him; Glory be to Allah, the Magnificent. Two words that are light on the tongue, heavy on the Scale, and beloved to the Most Merciful.”",
    "source": "Sahih al-Bukhari 6682; Sahih Muslim 2694",
    "authenticity": "Muttafaqun ‘Alayh (Agreed Upon)",
    "sourceUrl": "https://sunnah.com/bukhari:6682"
  },
  {
    "id": "zikr-hawqalah",
    "topic": "Tasbih & Tahmid",
    "title": "Treasure from the Treasures of Paradise",
    "arabic": "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
    "transliteration": "La hawla wa la quwwata illa billah.",
    "translation": "“There is no might and no power except by Allah — it is a treasure from the treasures of Paradise.”",
    "source": "Sahih al-Bukhari 6384; Sahih Muslim 2704",
    "authenticity": "Muttafaqun ‘Alayh (Agreed Upon)",
    "sourceUrl": "https://sunnah.com/bukhari:6384"
  },
  {
    "id": "zikr-alhamdulillah-scales",
    "topic": "Tasbih & Tahmid",
    "title": "Alhamdulillah Fills the Scales",
    "arabic": "الْحَمْدُ لِلَّهِ",
    "transliteration": "Alhamdulillah.",
    "translation": "“Praise be to Allah (Alhamdulillah) fills the scales, and SubhanAllah and Alhamdulillah fill what is between the heavens and the earth.”",
    "source": "Sahih Muslim 223",
    "authenticity": "Sahih Muslim",
    "sourceUrl": "https://sunnah.com/muslim:223"
  },
  {
    "id": "zikr-tahlil-100",
    "topic": "Tahlil & Takbir",
    "title": "Tahlil & Sovereignty (100× Daily)",
    "arabic": "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
    "transliteration": "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa Huwa 'ala kulli shay'in qadir.",
    "translation": "“There is no deity except Allah alone, without partner. To Him belongs sovereignty and praise, and He is over all things competent.”",
    "source": "Sahih al-Bukhari 3293; Sahih Muslim 2691",
    "authenticity": "Muttafaqun ‘Alayh (Agreed Upon)",
    "recommendedCount": 100,
    "sourceUrl": "https://sunnah.com/bukhari:3293"
  },
  {
    "id": "zikr-best-dhikr",
    "topic": "Tahlil & Takbir",
    "title": "The Best Dhikr: La ilaha illallah",
    "arabic": "لَا إِلَهَ إِلَّا اللَّهُ",
    "transliteration": "La ilaha illallah.",
    "translation": "“There is no deity worthy of worship except Allah — the best remembrance is La ilaha illallah, and the best supplication is Alhamdulillah.”",
    "source": "Jami' at-Tirmidhi 3383",
    "authenticity": "Authentic (Hasan)",
    "sourceUrl": "https://sunnah.com/tirmidhi:3383"
  },
  {
    "id": "zikr-allahu-akbar-kabira",
    "topic": "Tahlil & Takbir",
    "title": "Allahu Akbar Kabira (Opening of Prayer)",
    "arabic": "اللَّهُ أَكْبَرُ كَبِيرًا، وَالْحَمْدُ لِلَّهِ كَثِيرًا، وَسُبْحَانَ اللَّهِ بُكْرَةً وَأَصِيلًا",
    "transliteration": "Allahu Akbar kabira, wal-hamdulillahi kathira, wa SubhanAllahi bukratan wa asila.",
    "translation": "“Allah is Most Great in greatness, much praise be to Allah, and glory be to Allah morning and evening.”",
    "source": "Sahih Muslim 601",
    "authenticity": "Sahih Muslim",
    "sourceUrl": "https://sunnah.com/muslim:601"
  },
  {
    "id": "zikr-istighfar-100",
    "topic": "Istighfar",
    "title": "Astaghfirullah (100× Daily)",
    "arabic": "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ",
    "transliteration": "Astaghfirullaha wa atubu ilayh.",
    "translation": "“I seek forgiveness from Allah and repent to Him. By Allah, I seek forgiveness from Allah and turn to Him in repentance more than seventy times a day (and in Muslim: one hundred times).”",
    "source": "Sahih al-Bukhari 6307; Sahih Muslim 2702",
    "authenticity": "Muttafaqun ‘Alayh (Agreed Upon)",
    "recommendedCount": 100,
    "sourceUrl": "https://sunnah.com/bukhari:6307"
  },
  {
    "id": "zikr-sayyid-al-istighfar",
    "topic": "Istighfar",
    "title": "Sayyid al-Istighfar (Master Supplication for Forgiveness)",
    "arabic": "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
    "transliteration": "Allahumma Anta Rabbi la ilaha illa Anta, khalaqtani wa ana 'abduka, wa ana 'ala 'ahdika wa wa'dika mastata'tu, a'udhu bika min sharri ma sana'tu, abu'u laka bini'matika 'alayya, wa abu'u bidhanbi faghfir li fa'innahu la yaghfirudh-dhunuba illa Anta.",
    "translation": "“O Allah, You are my Lord, none has the right to be worshipped except You. You created me and I am Your servant, and I abide by Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I acknowledge Your favor upon me and I acknowledge my sin, so forgive me, for verily none can forgive sins except You.”",
    "source": "Sahih al-Bukhari 6306",
    "authenticity": "Sahih al-Bukhari",
    "sourceUrl": "https://sunnah.com/bukhari:6306"
  },
  {
    "id": "zikr-four-beloved-words",
    "topic": "Comprehensive Dhikr",
    "title": "The Four Most Beloved Words to Allah",
    "arabic": "سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ",
    "transliteration": "SubhanAllah, wal-hamdulillah, wa la ilaha illallah, wallahu Akbar.",
    "translation": "“The most beloved words to Allah are four: SubhanAllah, Alhamdulillah, La ilaha illallah, and Allahu Akbar. It does not matter which of them you begin with.”",
    "source": "Sahih Muslim 2137",
    "authenticity": "Sahih Muslim",
    "sourceUrl": "https://sunnah.com/muslim:2137"
  },
  {
    "id": "zikr-raditu-billahi-rabban",
    "topic": "Comprehensive Dhikr",
    "title": "Morning & Evening Contentment (3×)",
    "arabic": "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا",
    "transliteration": "Raditu billahi Rabban, wa bil-Islami dinan, wa bi-Muhammadin (sallAllahu ‘alayhi wa sallam) nabiyya.",
    "translation": "“I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad ﷺ as my Prophet — whoever says this three times in the morning and evening, Allah guarantees to please him on the Day of Resurrection.”",
    "source": "Sunan Abi Dawud 5072",
    "authenticity": "Weak in Abi Dawud 5072 (Al-Albani); wording Sahih in Muslim 386 (after Adhan)",
    "recommendedCount": 3,
    "sourceUrl": "https://sunnah.com/abudawud:5072"
  },
  {
    "id": "zikr-before-sleep",
    "topic": "Daily Life Zikr",
    "title": "Before Sleeping",
    "arabic": "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا",
    "transliteration": "Bismika Allahumma amutu wa ahya.",
    "translation": "“In Your name, O Allah, I die and I live.”",
    "source": "Sahih al-Bukhari 6324",
    "authenticity": "Sahih al-Bukhari",
    "sourceUrl": "https://sunnah.com/bukhari:6324"
  },
  {
    "id": "zikr-after-waking",
    "topic": "Daily Life Zikr",
    "title": "Upon Waking Up",
    "arabic": "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ",
    "transliteration": "Alhamdulillahil-ladhi ahyana ba'da ma amatana wa ilayhin-nushur.",
    "translation": "“All praise is for Allah who gave us life after having taken it from us, and unto Him is the resurrection.”",
    "source": "Sahih al-Bukhari 6312",
    "authenticity": "Sahih al-Bukhari",
    "sourceUrl": "https://sunnah.com/bukhari:6312"
  },
  {
    "id": "zikr-entering-mosque",
    "topic": "Daily Life Zikr",
    "title": "Upon Entering the Mosque",
    "arabic": "اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ",
    "transliteration": "Allahumma-ftah li abwaba rahmatik.",
    "translation": "“O Allah, open for me the doors of Your mercy.”",
    "source": "Sahih Muslim 713",
    "authenticity": "Sahih Muslim",
    "sourceUrl": "https://sunnah.com/muslim:713"
  },
  {
    "id": "zikr-leaving-mosque",
    "topic": "Daily Life Zikr",
    "title": "Upon Leaving the Mosque",
    "arabic": "اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ",
    "transliteration": "Allahumma inni as'aluka min fadlik.",
    "translation": "“O Allah, indeed I ask You of Your bounty.”",
    "source": "Sahih Muslim 713",
    "authenticity": "Sahih Muslim",
    "sourceUrl": "https://sunnah.com/muslim:713"
  },
  {
    "id": "zikr-ayat-al-kursi",
    "topic": "Protection Zikr",
    "title": "Ayat al-Kursi After Every Prescribed Prayer",
    "arabic": "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ",
    "transliteration": "Allahu la ilaha illa Huwal-Hayyul-Qayyum, la ta'khudhuhu sinatun wa la nawm, lahu ma fis-samawati wa ma fil-ard, man dhal-ladhi yashfa'u 'indahu illa bi-idhnih, ya'lamu ma bayna aydihim wa ma khalfahum, wa la yuhituna bi-shay'in min 'ilmihi illa bima sha', wasi'a kursiyyuhus-samawati wal-ard, wa la ya'uduhu hifzhuhuma, wa Huwal-'Aliyyul-'Azim.",
    "translation": "“Allah — there is no deity except Him, the Ever-Living, the Self-Sustaining. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth. Who is it that can intercede with Him except by His permission? He knows what is before them and what will be after them, and they encompass not a thing of His knowledge except for what He wills. His Kursi extends over the heavens and the earth, and their preservation tires Him not. And He is the Most High, the Most Great.” (Qur’an 2:255 — Reciting Ayat al-Kursi before sleep brings a guardian from Allah, and after each prescribed prayer nothing stands between the reciter and Paradise except death.)",
    "source": "Qur'an 2:255 · Sahih al-Bukhari 2311 / an-Nasa'i 9928",
    "authenticity": "Qur’an & Sahih Hadith",
    "sourceUrl": "https://sunnah.com/bukhari:2311"
  },
  {
    "id": "zikr-three-quls",
    "topic": "Protection Zikr",
    "title": "Al-Mu‘awwidhat (Al-Ikhlas, Al-Falaq, An-Nas) 3× Morning & Evening",
    "arabic": "قُلْ هُوَ اللَّهُ أَحَدٌ · قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ · قُلْ أَعُوذُ بِرَبِّ النَّاسِ",
    "transliteration": "Qul Huwallahu Ahad · Qul a‘udhu bi-Rabbil-falaq · Qul a‘udhu bi-Rabbin-nas (3× each).",
    "translation": "“Recite Surah Al-Ikhlas and the Mu‘awwidhatayn (Al-Falaq and An-Nas) three times in the morning and evening; they will suffice you against everything.”",
    "source": "Sunan Abi Dawud 5082; Jami‘ at-Tirmidhi 3575",
    "authenticity": "Authentic (Hasan Sahih)",
    "recommendedCount": 3,
    "sourceUrl": "https://sunnah.com/abudawud:5082"
  },
  {
    "id": "zikr-perfect-words",
    "topic": "Protection Zikr",
    "title": "Refuge in the Perfect Words of Allah",
    "arabic": "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ",
    "transliteration": "A'udhu bi kalimatillahit-tammati min sharri ma khalaq.",
    "translation": "“I seek refuge in the perfect words of Allah from the evil of what He has created.”",
    "source": "Sahih Muslim 2708",
    "authenticity": "Sahih Muslim",
    "sourceUrl": "https://sunnah.com/muslim:2708"
  },
  {
    "id": "zikr-bismillah-la-yadurru",
    "topic": "Protection Zikr",
    "title": "In the Name of Allah (3× Morning & Evening)",
    "arabic": "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
    "transliteration": "Bismillahil-ladhi la yadurru ma'as-mihi shay'un fil-ardi wa la fis-sama'i wa Huwas-Sami'ul-'Alim.",
    "translation": "“In the name of Allah, with whose name nothing on earth or in heaven can cause harm, and He is the All-Hearing, the All-Knowing.”",
    "source": "Sunan Abi Dawud 5088; Jami' at-Tirmidhi 3388",
    "authenticity": "Authentic (Hasan Sahih)",
    "recommendedCount": 3,
    "sourceUrl": "https://sunnah.com/abudawud:5088"
  },
  {
    "id": "zikr-after-adhan",
    "topic": "Prayer-related Zikr",
    "title": "Supplication After the Adhan",
    "arabic": "اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ",
    "transliteration": "Allahumma Rabba hadhihid-da'watit-tammah, was-salatil-qa'imah, ati Muhammadanil-wasilata wal-fadilah, wab'ath-hu maqaman mahmudanil-ladhi wa'adtah.",
    "translation": "“O Allah, Lord of this perfect call and established prayer, grant Muhammad the Wasilah and excellence, and raise him to the praiseworthy station You have promised him.”",
    "source": "Sahih al-Bukhari 614",
    "authenticity": "Sahih al-Bukhari",
    "sourceUrl": "https://sunnah.com/bukhari:614"
  },
  {
    "id": "zikr-between-adhan-iqamah",
    "topic": "Prayer-related Zikr",
    "title": "Supplication Between Adhan and Iqamah",
    "arabic": "الدُّعَاءُ لَا يُرَدُّ بَيْنَ الْأَذَانِ وَالْإِقَامَةِ",
    "transliteration": "Ad-du'a'u la yuraddu baynal-adhani wal-iqamah.",
    "translation": "“A supplication made between the Adhan (call to prayer) and the Iqamah is never rejected.”",
    "source": "Sunan Abi Dawud 521; Jami‘ at-Tirmidhi 212",
    "authenticity": "Authentic (Sahih)",
    "sourceUrl": "https://sunnah.com/abudawud:521"
  },
  {
    "id": "zikr-istighfar-after-prayer-3x",
    "topic": "Prayer-related Zikr",
    "title": "Astaghfirullah Immediately After Salam (3×)",
    "arabic": "أَسْتَغْفِرُ اللَّهَ (٣) · اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ",
    "transliteration": "Astaghfirullah (3×). Allahumma Antas-Salam wa minkas-salam, tabarakta ya Dhal-Jalali wal-Ikram.",
    "translation": "“I seek Allah’s forgiveness (three times). O Allah, You are Peace and from You comes peace; blessed are You, O Possessor of Majesty and Honor.”",
    "source": "Sahih Muslim 591",
    "authenticity": "Sahih Muslim",
    "recommendedCount": 3,
    "sourceUrl": "https://sunnah.com/muslim:591"
  },
  {
    "id": "zikr-help-remember-after-prayer",
    "topic": "Prayer-related Zikr",
    "title": "Help Me Remember & Thank You After Prayer",
    "arabic": "اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ",
    "transliteration": "Allahumma a'inni 'ala dhikrika wa shukrika wa husni 'ibadatik.",
    "translation": "“O Allah, help me to remember You, to give thanks to You, and to worship You in the best of manners.”",
    "source": "Sunan Abi Dawud 1522",
    "authenticity": "Authentic (Sahih)",
    "sourceUrl": "https://sunnah.com/abudawud:1522"
  },
  {
    "id": "zikr-tahlil-10x",
    "topic": "Numeric & Powerful Zikr",
    "title": "La ilaha illallah wahdahu (10×) — Equal to Freeing Four Slaves",
    "arabic": "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
    "transliteration": "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa Huwa 'ala kulli shay'in qadir (10×).",
    "translation": "“Whoever says this ten times will have the reward equal to freeing four slaves from the descendants of Isma‘il.”",
    "source": "Sahih al-Bukhari 6404; Sahih Muslim 2693",
    "authenticity": "Muttafaqun ‘Alayh (Agreed Upon)",
    "recommendedCount": 10,
    "sourceUrl": "https://sunnah.com/bukhari:6404"
  },
  {
    "id": "zikr-trees-in-paradise",
    "topic": "Numeric & Powerful Zikr",
    "title": "Trees Planted in Paradise",
    "arabic": "سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ",
    "transliteration": "SubhanAllah, wal-hamdulillah, wa la ilaha illallah, wallahu Akbar.",
    "translation": "“Ibrahim (peace be upon him) said: Tell your Ummah that Paradise has pure soil and sweet water, and it is a flat plain whose plants are SubhanAllah, Alhamdulillah, La ilaha illallah, and Allahu Akbar.”",
    "source": "Jami' at-Tirmidhi 3462",
    "authenticity": "Authentic (Hasan)",
    "sourceUrl": "https://sunnah.com/tirmidhi:3462"
  },
  ...ADHKAR_CATALOG,
]
