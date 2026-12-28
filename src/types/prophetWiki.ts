export interface WikiInfobox {
  epithet: string
  origin: string
  era: string
  region: string
  people: string
  lineage: string
  relatives: string
  scripture?: string
  miracles: string
  quranMentions: string
  passing: string
  predecessorSlug?: string
  predecessorLabel?: string
  successorSlug?: string
  successorLabel?: string
  classification: string
}

export interface WikiSection {
  id: string
  title: string
  paragraphs: string[]
  subsections?: {
    id: string
    title: string
    paragraphs: string[]
  }[]
  citations?: number[]
}

export interface WikiTimelineRow {
  stage: string
  event: string
  significance: string
}

export interface WikiSeeAlsoLink {
  slug: string
  label: string
  relation: string
}

export interface WikiReference {
  number: number
  text: string
  source?: string
}

export interface ProphetWikiArticle {
  slug: string
  subtitle: string
  lead: string
  infobox: WikiInfobox
  sections: WikiSection[]
  timeline: WikiTimelineRow[]
  seeAlso: WikiSeeAlsoLink[]
  references: WikiReference[]
  quranicNote?: string
}
