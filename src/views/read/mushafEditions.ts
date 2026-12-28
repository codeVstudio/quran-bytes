import { mediaUrl } from '@/configs/media.config'
import { clampMushafPage } from './mushafCatalog'

export type MushafEditionId =
  | 'hafs-madinah'
  | 'indopak-hafs'
  | 'warsh-maghribi'
  | 'qalun-nafi'
  | 'duri-sudanese'
  | 'shubah-asim'
  | 'susi-abu-amr'

export type MushafTypesetVariant =
  | 'indopak'
  | 'warsh'
  | 'qaloon'
  | 'doori'
  | 'shouba'
  | 'soosi'

export type MushafRenderKind = 'image' | 'qcf' | MushafTypesetVariant

export interface MushafOpeningPageMeta {
  /** Exact inter-line separator Y positions in 1260×2009 overlay coordinates */
  seps: readonly number[]
  /** Top edge of the opening text block (below the built-in Surah title) */
  topY: number
  /** Bottom edge of the opening text block */
  bottomY: number
  /** Optional Bismillah row vertical bounds for decorative framing (behind ink) */
  bismillahBand?: {
    topY: number
    bottomY: number
  }
}

export interface MushafSvgLineMeta {
  openingMinY: number
  defaultStep: number
  defaultBaseY: number
  /** Verified shift (in 1260×2009 units) from ayah_y midpoint to true inter-line ink valley */
  lineYOffset: number
  /** Exact SVG viewBox for opening pages (1 & 2) to align ayah polygons pixel-perfectly */
  openingViewBox: string
  /** Exact SVG viewBox for body pages (3–604) to align ayah polygons pixel-perfectly */
  bodyViewBox: string
  openingPages: {
    1: MushafOpeningPageMeta
    2: MushafOpeningPageMeta
  }
  getJsonUrl: (page: number) => string
}

export interface MushafEdition {
  id: MushafEditionId
  order: number
  shortLabel: string
  title: string
  arabicLabel: string
  kicker: string
  riwayah: string
  description: string
  renderKind: MushafRenderKind
  hasLineSeparators: boolean
  sourceNote: string
  getAssetUrls?: (page: number) => string[]
  svgLineMeta?: MushafSvgLineMeta
}

const LOCAL_SVG_BASE = mediaUrl('legacy-pages/svg')
const LOCAL_PNG_BASE = mediaUrl('legacy-pages/png/width_1260')
const QURAN_WS_SVG_BASE = 'https://cdn.quran.ws/svg/pages/v1.1.1'
const QURAN_WS_RAW_BASE = 'https://raw.githubusercontent.com/quran-ws/quran-svg/main/mushafs'

function padPage(page: number): string {
  return String(clampMushafPage(page)).padStart(3, '0')
}

function getQuranWsSvgUrls(cdnFolder: string, repoFolder: string, page: number): string[] {
  const pad = padPage(page)
  return [
    `${LOCAL_SVG_BASE}/${cdnFolder}/${pad}.svg`,
    `${QURAN_WS_SVG_BASE}/${cdnFolder}/${pad}.svg`,
    `${QURAN_WS_RAW_BASE}/${repoFolder}/svg/${pad}.svg`,
  ]
}

function createSvgLineMeta(
  cdnFolder: string,
  openingMinY: number,
  defaultStep: number,
  defaultBaseY: number,
  lineYOffset: number,
  openingViewBox: string,
  bodyViewBox: string,
  openingPages: MushafSvgLineMeta['openingPages'],
): MushafSvgLineMeta {
  return {
    openingMinY,
    defaultStep,
    defaultBaseY,
    lineYOffset,
    openingViewBox,
    bodyViewBox,
    openingPages,
    getJsonUrl: (page) => `${QURAN_WS_SVG_BASE}/${cdnFolder}/${padPage(page)}.json`,
  }
}

export const MUSHAF_EDITIONS: readonly MushafEdition[] = [
  {
    id: 'hafs-madinah',
    order: 1,
    shortLabel: 'Madinah · Hafs',
    title: 'Madinah Uthmani – Hafs',
    arabicLabel: 'حفص عن عاصم',
    kicker: 'Madinah Mushaf · Hafs',
    riwayah: 'Hafs ‘an Asim',
    description: 'Hafs ‘an Asim. The standard Madinah Mushaf style.',
    renderKind: 'qcf',
    hasLineSeparators: true,
    sourceNote: 'King Fahd Complex QCF v2 per-page Madinah Mushaf (604 pages)',
    getAssetUrls: (page) => {
      const pad = padPage(page)
      return [
        ...getQuranWsSvgUrls('hafs-kfqc', 'hafs/kfqc', page),
        `${LOCAL_PNG_BASE}/page${pad}.png`,
        `https://files.quran.app/hafs/madani/width_1260/page${pad}.png`,
      ]
    },
    svgLineMeta: createSvgLineMeta(
      'hafs-kfqc',
      -198.4777,
      35.86,
      28.73,
      -16,
      '-53.3109 -198.4777 345 550',
      '0 0 345 550',
      {
        1: {
          seps: [892, 1002, 1104, 1202, 1302, 1418],
          topY: 792,
          bottomY: 1531,
          bismillahBand: { topY: 792, bottomY: 892 },
        },
        2: {
          seps: [890, 987, 1112, 1198, 1319, 1416],
          topY: 792,
          bottomY: 1530,
          bismillahBand: { topY: 792, bottomY: 890 },
        },
      },
    ),
  },
  {
    id: 'indopak-hafs',
    order: 2,
    shortLabel: 'Indo-Pak · Hafs',
    title: 'Indo-Pak – Hafs',
    arabicLabel: 'خط نستعليق هندي باكستاني',
    kicker: 'Indo-Pak Mushaf · Nastaliq',
    riwayah: 'Hafs ‘an Asim',
    description: 'South Asian Nastaliq-style Quran presentation.',
    renderKind: 'indopak',
    hasLineSeparators: false,
    sourceNote: 'Indo-Pak Nastaliq matched font & dataset (604 pages)',
  },
  {
    id: 'warsh-maghribi',
    order: 3,
    shortLabel: 'Maghribi · Warsh',
    title: 'Maghribi – Warsh',
    arabicLabel: 'ورش عن نافع',
    kicker: 'Maghribi Mushaf · Warsh',
    riwayah: 'Warsh ‘an Nafi‘',
    description: 'Maghribi script with Warsh ‘an Nafi‘.',
    renderKind: 'warsh',
    hasLineSeparators: false,
    sourceNote: 'King Fahd Complex Warsh v10 font & text (604 pages)',
    getAssetUrls: (page) => getQuranWsSvgUrls('warsh-kfqc', 'warsh/kfqc', page),
    svgLineMeta: createSvgLineMeta(
      'warsh-kfqc',
      -213.6427,
      35.2,
      29.63,
      -14,
      '-53.8766 -213.6427 345 550',
      '-6 0 345 550',
      {
        1: {
          seps: [1027, 1155, 1248, 1367, 1500],
          topY: 913,
          bottomY: 1611,
        },
        2: {
          seps: [1031, 1129, 1264, 1378, 1498],
          topY: 904,
          bottomY: 1623,
          bismillahBand: { topY: 904, bottomY: 1031 },
        },
      },
    ),
  },
  {
    id: 'qalun-nafi',
    order: 4,
    shortLabel: 'Qalun · Nafi‘',
    title: 'Qalun – Nafi‘',
    arabicLabel: 'قالون عن نافع',
    kicker: 'Qalun Mushaf · Nafi‘',
    riwayah: 'Qalun ‘an Nafi‘',
    description: 'Qalun ‘an Nafi‘.',
    renderKind: 'qaloon',
    hasLineSeparators: false,
    sourceNote: 'King Fahd Complex Qalun v10 font & text (604 pages)',
    getAssetUrls: (page) => getQuranWsSvgUrls('qalon-kfqc', 'qalon/kfqc', page),
    svgLineMeta: createSvgLineMeta(
      'qalon-kfqc',
      -214.0705,
      35.2,
      29.55,
      -12,
      '-54.0234 -214.0705 345 550',
      '-6 0 345 550',
      {
        1: {
          seps: [1030, 1146, 1253, 1370, 1506],
          topY: 913,
          bottomY: 1615,
        },
        2: {
          seps: [1008, 1130, 1252, 1368, 1488],
          topY: 902,
          bottomY: 1623,
          bismillahBand: { topY: 902, bottomY: 1008 },
        },
      },
    ),
  },
  {
    id: 'duri-sudanese',
    order: 5,
    shortLabel: 'Sudanese · Al-Duri',
    title: 'Sudanese – Al-Duri',
    arabicLabel: 'الدوري عن أبي عمرو',
    kicker: 'Sudanese Mushaf · Al-Duri',
    riwayah: 'Al-Duri ‘an Abi Amr',
    description: 'Al-Duri ‘an Abi Amr.',
    renderKind: 'doori',
    hasLineSeparators: false,
    sourceNote: 'King Fahd Complex Al-Duri v9 font & text (604 pages)',
    getAssetUrls: (page) => getQuranWsSvgUrls('douri-kfqc', 'douri/kfqc', page),
    svgLineMeta: createSvgLineMeta(
      'douri-kfqc',
      -197.1986,
      35.76,
      27.62,
      -12,
      '-54.4859 -197.1986 345 550',
      '0 0 345 550',
      {
        1: {
          seps: [995, 1103, 1202, 1305, 1422],
          topY: 889,
          bottomY: 1536,
        },
        2: {
          seps: [992, 1107, 1212, 1317, 1431],
          topY: 898,
          bottomY: 1544,
          bismillahBand: { topY: 898, bottomY: 992 },
        },
      },
    ),
  },
  {
    id: 'shubah-asim',
    order: 6,
    shortLabel: 'Shu’bah · Asim',
    title: "Shu'bah – Asim",
    arabicLabel: 'شعبة عن عاصم',
    kicker: "Shu'bah Mushaf · Asim",
    riwayah: "Shu'bah ‘an Asim",
    description: "Shu'bah ‘an Asim.",
    renderKind: 'shouba',
    hasLineSeparators: false,
    sourceNote: "King Fahd Complex Shu'bah v8 font & text (604 pages)",
    getAssetUrls: (page) => getQuranWsSvgUrls('shubah-kfqc', 'shubah/kfqc', page),
    svgLineMeta: createSvgLineMeta(
      'shubah-kfqc',
      -196.4905,
      35.87,
      28.72,
      -18,
      '-53.3844 -196.4905 345 550',
      '0 0 345 550',
      {
        1: {
          seps: [875, 985, 1095, 1195, 1299, 1419],
          topY: 768,
          bottomY: 1537,
          bismillahBand: { topY: 768, bottomY: 875 },
        },
        2: {
          seps: [873, 975, 1089, 1194, 1304, 1420],
          topY: 774,
          bottomY: 1538,
          bismillahBand: { topY: 774, bottomY: 873 },
        },
      },
    ),
  },
  {
    id: 'susi-abu-amr',
    order: 7,
    shortLabel: 'Al-Susi · Abu Amr',
    title: 'Al-Susi – Abu Amr',
    arabicLabel: 'السوسي عن أبي عمرو',
    kicker: 'Al-Susi Mushaf · Abu Amr',
    riwayah: 'Al-Susi ‘an Abi Amr',
    description: 'Al-Susi ‘an Abi Amr.',
    renderKind: 'soosi',
    hasLineSeparators: false,
    sourceNote: 'King Fahd Complex Al-Susi v9 font & text (604 pages)',
  },
] as const

export const DEFAULT_MUSHAF_EDITION_ID: MushafEditionId = 'hafs-madinah'

export function isValidMushafEditionId(value: string | null | undefined): value is MushafEditionId {
  return MUSHAF_EDITIONS.some((ed) => ed.id === value)
}

export function getMushafEdition(id: string | null | undefined): MushafEdition {
  return MUSHAF_EDITIONS.find((ed) => ed.id === id) ?? MUSHAF_EDITIONS[0]
}
