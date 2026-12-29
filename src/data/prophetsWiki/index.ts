import type { ProphetWikiArticle } from '@/types/prophetWiki'
import { WIKI_BATCH_1 } from './batch1'
import { WIKI_BATCH_2 } from './batch2'
import { WIKI_BATCH_3 } from './batch3'
import { WIKI_BATCH_4 } from './batch4'
import { WIKI_BATCH_5 } from './batch5'

export const PROPHET_WIKI_ARTICLES: Record<string, ProphetWikiArticle> = {
  ...WIKI_BATCH_1,
  ...WIKI_BATCH_2,
  ...WIKI_BATCH_3,
  ...WIKI_BATCH_4,
  ...WIKI_BATCH_5,
}

export function getProphetWiki(slug: string): ProphetWikiArticle | undefined {
  return PROPHET_WIKI_ARTICLES[slug]
}

export function getAllWikiSlugs(): string[] {
  return Object.keys(PROPHET_WIKI_ARTICLES)
}
