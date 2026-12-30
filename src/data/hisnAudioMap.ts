/**
 * Verified playable Arabic audio URLs from Hisnul Muslim (https://www.hisnmuslim.com/api/ar/husn_ar.json).
 *
 * Zikr Verification Gate:
 * - Playable Zikr entries: ONLY 2 directly listened & verified exact matches (#91, #96).
 * - Preserved Dua entries: 34 (unchanged).
 * - Pending Zikr entries: 80 text-matched mappings stored separately in PENDING_ZIKR_AUDIO_MAP
 *   and NOT playable until each MP3 recording is directly listened to and verified.
 */
export const HISN_AUDIO_MAP: Record<string, string> = {
  'dua-contentment': 'https://www.hisnmuslim.com/audio/ar/87.mp3', // Hisn #87
  'dua-gratitude': 'https://www.hisnmuslim.com/audio/ar/59.mp3', // Hisn #59
  'expanded-dua-h14': 'https://www.hisnmuslim.com/audio/ar/61.mp3', // Hisn #61
  'expanded-dua-h2': 'https://www.hisnmuslim.com/audio/ar/157.mp3', // Hisn #157
  'expanded-dua-h6': 'https://www.hisnmuslim.com/audio/ar/30.mp3', // Hisn #30
  'expanded-dua-h8': 'https://www.hisnmuslim.com/audio/ar/125.mp3', // Hisn #125
  'pdf-dua-22': 'https://www.hisnmuslim.com/audio/ar/86.mp3', // Hisn #86
  'pdf-dua-23': 'https://www.hisnmuslim.com/audio/ar/216.mp3', // Hisn #216
  'pdf-dua-37': 'https://www.hisnmuslim.com/audio/ar/235.mp3', // Hisn #235
  'pdf-dua-38': 'https://www.hisnmuslim.com/audio/ar/136.mp3', // Hisn #136
  'pdf-dua-39': 'https://www.hisnmuslim.com/audio/ar/49.mp3', // Hisn #49
  'pdf-dua-40': 'https://www.hisnmuslim.com/audio/ar/121.mp3', // Hisn #121
  'pdf-dua-5': 'https://www.hisnmuslim.com/audio/ar/79.mp3', // Hisn #79
  'pdf-dua-6': 'https://www.hisnmuslim.com/audio/ar/96.mp3', // Hisn #96
  'pdf-dua-61': 'https://www.hisnmuslim.com/audio/ar/124.mp3', // Hisn #124
  'pdf-dua-63': 'https://www.hisnmuslim.com/audio/ar/128.mp3', // Hisn #128
  'pdf-dua-67': 'https://www.hisnmuslim.com/audio/ar/83.mp3', // Hisn #83
  'pdf-dua-72': 'https://www.hisnmuslim.com/audio/ar/61.mp3', // Hisn #61
  'pdf-dua-76': 'https://www.hisnmuslim.com/audio/ar/16.mp3', // Hisn #16
  'pdf-dua-78': 'https://www.hisnmuslim.com/audio/ar/105.mp3', // Hisn #105
  'pdf-dua-79': 'https://www.hisnmuslim.com/audio/ar/1.mp3', // Hisn #1
  'pdf-dua-80': 'https://www.hisnmuslim.com/audio/ar/12.mp3', // Hisn #12
  'pdf-dua-81': 'https://www.hisnmuslim.com/audio/ar/180.mp3', // Hisn #180
  'sunnah-dua-12': 'https://www.hisnmuslim.com/audio/ar/235.mp3', // Hisn #235
  'sunnah-dua-14': 'https://www.hisnmuslim.com/audio/ar/6.mp3', // Hisn #6
  'sunnah-dua-15': 'https://www.hisnmuslim.com/audio/ar/10.mp3', // Hisn #10
  'sunnah-dua-20': 'https://www.hisnmuslim.com/audio/ar/120.mp3', // Hisn #120
  'sunnah-dua-21': 'https://www.hisnmuslim.com/audio/ar/122.mp3', // Hisn #122
  'sunnah-dua-22': 'https://www.hisnmuslim.com/audio/ar/94.mp3', // Hisn #94
  'sunnah-dua-23': 'https://www.hisnmuslim.com/audio/ar/96.mp3', // Hisn #96
  'sunnah-dua-24': 'https://www.hisnmuslim.com/audio/ar/147.mp3', // Hisn #147
  'sunnah-dua-25': 'https://www.hisnmuslim.com/audio/ar/148.mp3', // Hisn #148
  'sunnah-dua-26': 'https://www.hisnmuslim.com/audio/ar/93.mp3', // Hisn #93
  'sunnah-dua-7': 'https://www.hisnmuslim.com/audio/ar/57.mp3', // Hisn #57
  'zikr-istighfar-100': 'https://www.hisnmuslim.com/audio/ar/96.mp3', // Hisn #96
  'zikr-subhanallahi-wa-bihamdihi-100': 'https://www.hisnmuslim.com/audio/ar/91.mp3', // Hisn #91
}

/**
 * Pending verification (80 text-matched Zikr mappings from Hisnul Muslim).
 * Preserved for future direct audio inspection — intentionally NOT read by quranAudioHelper.ts
 * so their Listen buttons remain hidden in the UI until individually verified.
 */
export const PENDING_ZIKR_AUDIO_MAP: Record<string, string> = {
  'zikr-adhkar-1': 'https://www.hisnmuslim.com/audio/ar/5.mp3', // Hisn #5
  'zikr-adhkar-10': 'https://www.hisnmuslim.com/audio/ar/17.mp3', // Hisn #17
  'zikr-adhkar-16': 'https://www.hisnmuslim.com/audio/ar/23.mp3', // Hisn #23
  'zikr-adhkar-21': 'https://www.hisnmuslim.com/audio/ar/27.mp3', // Hisn #27
  'zikr-adhkar-23': 'https://www.hisnmuslim.com/audio/ar/28.mp3', // Hisn #28
  'zikr-adhkar-24': 'https://www.hisnmuslim.com/audio/ar/33.mp3', // Hisn #33
  'zikr-adhkar-25': 'https://www.hisnmuslim.com/audio/ar/35.mp3', // Hisn #35
  'zikr-adhkar-26': 'https://www.hisnmuslim.com/audio/ar/36.mp3', // Hisn #36
  'zikr-adhkar-27': 'https://www.hisnmuslim.com/audio/ar/41.mp3', // Hisn #41
  'zikr-adhkar-28': 'https://www.hisnmuslim.com/audio/ar/46.mp3', // Hisn #46
  'zikr-adhkar-29': 'https://www.hisnmuslim.com/audio/ar/48.mp3', // Hisn #48
  'zikr-adhkar-3': 'https://www.hisnmuslim.com/audio/ar/8.mp3', // Hisn #8
  'zikr-adhkar-31': 'https://www.hisnmuslim.com/audio/ar/85.mp3', // Hisn #85
  'zikr-adhkar-35': 'https://www.hisnmuslim.com/audio/ar/80.mp3', // Hisn #80
  'zikr-adhkar-36': 'https://www.hisnmuslim.com/audio/ar/81.mp3', // Hisn #81
  'zikr-adhkar-4': 'https://www.hisnmuslim.com/audio/ar/12.mp3', // Hisn #12
  'zikr-adhkar-40': 'https://www.hisnmuslim.com/audio/ar/83.mp3', // Hisn #83
  'zikr-adhkar-42': 'https://www.hisnmuslim.com/audio/ar/102.mp3', // Hisn #102
  'zikr-adhkar-43': 'https://www.hisnmuslim.com/audio/ar/104.mp3', // Hisn #104
  'zikr-adhkar-44': 'https://www.hisnmuslim.com/audio/ar/108.mp3', // Hisn #108
  'zikr-adhkar-46': 'https://www.hisnmuslim.com/audio/ar/103.mp3', // Hisn #103
  'zikr-adhkar-48': 'https://www.hisnmuslim.com/audio/ar/112.mp3', // Hisn #112
  'zikr-adhkar-49': 'https://www.hisnmuslim.com/audio/ar/113.mp3', // Hisn #113
  'zikr-adhkar-51': 'https://www.hisnmuslim.com/audio/ar/167.mp3', // Hisn #167
  'zikr-adhkar-52': 'https://www.hisnmuslim.com/audio/ar/172.mp3', // Hisn #172
  'zikr-adhkar-54': 'https://www.hisnmuslim.com/audio/ar/173.mp3', // Hisn #173
  'zikr-adhkar-55': 'https://www.hisnmuslim.com/audio/ar/174.mp3', // Hisn #174
  'zikr-adhkar-56': 'https://www.hisnmuslim.com/audio/ar/168.mp3', // Hisn #168
  'zikr-adhkar-6': 'https://www.hisnmuslim.com/audio/ar/11.mp3', // Hisn #11
  'zikr-adhkar-60': 'https://www.hisnmuslim.com/audio/ar/193.mp3', // Hisn #193
  'zikr-adhkar-61': 'https://www.hisnmuslim.com/audio/ar/12.mp3', // Hisn #12
  'zikr-adhkar-63': 'https://www.hisnmuslim.com/audio/ar/181.mp3', // Hisn #181
  'zikr-adhkar-65': 'https://www.hisnmuslim.com/audio/ar/183.mp3', // Hisn #183
  'zikr-adhkar-67': 'https://www.hisnmuslim.com/audio/ar/176.mp3', // Hisn #176
  'zikr-adhkar-68': 'https://www.hisnmuslim.com/audio/ar/186.mp3', // Hisn #186
  'zikr-adhkar-79': 'https://www.hisnmuslim.com/audio/ar/12.mp3', // Hisn #12
  'zikr-adhkar-8': 'https://www.hisnmuslim.com/audio/ar/15.mp3', // Hisn #15
  'zikr-adhkar-80': 'https://www.hisnmuslim.com/audio/ar/212.mp3', // Hisn #212
  'zikr-adhkar-82': 'https://www.hisnmuslim.com/audio/ar/15.mp3', // Hisn #15
  'zikr-adhkar-84': 'https://www.hisnmuslim.com/audio/ar/198.mp3', // Hisn #198
  'zikr-adhkar-88': 'https://www.hisnmuslim.com/audio/ar/193.mp3', // Hisn #193
  'zikr-adhkar-89': 'https://www.hisnmuslim.com/audio/ar/194.mp3', // Hisn #194
  'zikr-adhkar-91': 'https://www.hisnmuslim.com/audio/ar/146.mp3', // Hisn #146
  'zikr-adhkar-94': 'https://www.hisnmuslim.com/audio/ar/165.mp3', // Hisn #165
  'zikr-adhkar-99': 'https://www.hisnmuslim.com/audio/ar/193.mp3', // Hisn #193
  'zikr-after-adhan': 'https://www.hisnmuslim.com/audio/ar/25.mp3', // Hisn #25
  'zikr-after-waking': 'https://www.hisnmuslim.com/audio/ar/1.mp3', // Hisn #1
  'zikr-ayat-al-kursi': 'https://www.hisnmuslim.com/audio/ar/100.mp3', // Hisn #100
  'zikr-before-sleep': 'https://www.hisnmuslim.com/audio/ar/105.mp3', // Hisn #105
  'zikr-best-dhikr': 'https://www.hisnmuslim.com/audio/ar/245.mp3', // Hisn #245
  'zikr-bismillah-la-yadurru': 'https://www.hisnmuslim.com/audio/ar/86.mp3', // Hisn #86
  'zikr-help-remember-after-prayer': 'https://www.hisnmuslim.com/audio/ar/59.mp3', // Hisn #59
  'zikr-istighfar-after-prayer-3x': 'https://www.hisnmuslim.com/audio/ar/66.mp3', // Hisn #66
  'zikr-perfect-words': 'https://www.hisnmuslim.com/audio/ar/216.mp3', // Hisn #216
  'zikr-raditu-billahi-rabban': 'https://www.hisnmuslim.com/audio/ar/87.mp3', // Hisn #87
  'zikr-sayyid-al-istighfar': 'https://www.hisnmuslim.com/audio/ar/79.mp3', // Hisn #79
  'zikr-sunnah-1': 'https://www.hisnmuslim.com/audio/ar/77.mp3', // Hisn #77
  'zikr-sunnah-10': 'https://www.hisnmuslim.com/audio/ar/53.mp3', // Hisn #53
  'zikr-sunnah-11': 'https://www.hisnmuslim.com/audio/ar/47.mp3', // Hisn #47
  'zikr-sunnah-12': 'https://www.hisnmuslim.com/audio/ar/116.mp3', // Hisn #116
  'zikr-sunnah-19': 'https://www.hisnmuslim.com/audio/ar/12.mp3', // Hisn #12
  'zikr-sunnah-20': 'https://www.hisnmuslim.com/audio/ar/192.mp3', // Hisn #192
  'zikr-sunnah-22': 'https://www.hisnmuslim.com/audio/ar/190.mp3', // Hisn #190
  'zikr-sunnah-23': 'https://www.hisnmuslim.com/audio/ar/182.mp3', // Hisn #182
  'zikr-sunnah-25': 'https://www.hisnmuslim.com/audio/ar/154.mp3', // Hisn #154
  'zikr-sunnah-26': 'https://www.hisnmuslim.com/audio/ar/144.mp3', // Hisn #144
  'zikr-sunnah-28': 'https://www.hisnmuslim.com/audio/ar/126.mp3', // Hisn #126
  'zikr-sunnah-3': 'https://www.hisnmuslim.com/audio/ar/90.mp3', // Hisn #90
  'zikr-sunnah-31': 'https://www.hisnmuslim.com/audio/ar/169.mp3', // Hisn #169
  'zikr-sunnah-32': 'https://www.hisnmuslim.com/audio/ar/240.mp3', // Hisn #240
  'zikr-sunnah-36': 'https://www.hisnmuslim.com/audio/ar/60.mp3', // Hisn #60
  'zikr-sunnah-37': 'https://www.hisnmuslim.com/audio/ar/67.mp3', // Hisn #67
  'zikr-sunnah-38': 'https://www.hisnmuslim.com/audio/ar/68.mp3', // Hisn #68
  'zikr-sunnah-39': 'https://www.hisnmuslim.com/audio/ar/34.mp3', // Hisn #34
  'zikr-sunnah-41': 'https://www.hisnmuslim.com/audio/ar/39.mp3', // Hisn #39
  'zikr-sunnah-46': 'https://www.hisnmuslim.com/audio/ar/213.mp3', // Hisn #213
  'zikr-sunnah-7': 'https://www.hisnmuslim.com/audio/ar/39.mp3', // Hisn #39
  'zikr-sunnah-9': 'https://www.hisnmuslim.com/audio/ar/50.mp3', // Hisn #50
  'zikr-tahlil-100': 'https://www.hisnmuslim.com/audio/ar/93.mp3', // Hisn #93
  'zikr-tahlil-10x': 'https://www.hisnmuslim.com/audio/ar/93.mp3', // Hisn #93
}
