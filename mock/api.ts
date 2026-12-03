import { readFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite';
import type { Plugin, PreviewServer, ViteDevServer } from 'vite'

interface TaxonomyRecord {
  name: string
  slug: string
}

interface ArticleRecord {
  id: number
  title: string
  slug: string
  categorySlug: string
  date: string
  readingTime: number
  contentHtml: string
}

interface ArticleCategoryRecord {
  articleId: number
  categorySlug: string
  sortOrder: number
}

interface ArticleTagRecord {
  articleId: number
  tagSlug: string
  sortOrder: number
}

interface MockDatabase {
  site: API.SiteInfo
  categories: TaxonomyRecord[]
  tags: TaxonomyRecord[]
  articles: ArticleRecord[]
  articleCategories: ArticleCategoryRecord[]
  articleTags: ArticleTagRecord[]
}

type MockResponses = Record<string, unknown>
type Next = () => void

const dataFileNames = [
  'site.json',
  'categories.json',
  'tags.json',
  'articles.json',
  'article_categories.json',
  'article_tags.json',
] as const

function htmlToText(html: string) {
  return html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

function summarize(article: API.ArticleDetail): API.ArticleSummary {
  return {
    title: article.title,
    slug: article.slug,
    category: article.category,
    categories: article.categories,
    tags: article.tags,
    date: article.date,
    readingTime: article.readingTime,
  }
}

function buildTaxonomy(items: TaxonomyRecord[], slugs: string[]): API.TaxonomyItem[] {
  const counts = new Map<string, number>()
  for (const slug of slugs) counts.set(slug, (counts.get(slug) || 0) + 1)

  return items
    .map((item) => ({ ...item, count: counts.get(item.slug) || 0 }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'))
}

function groupByArticle<T>(relations: T[], articleId: (relation: T) => number, slug: (relation: T) => string) {
  const groups = new Map<number, string[]>()
  for (const relation of relations) {
    const id = articleId(relation)
    const values = groups.get(id) || []
    values.push(slug(relation))
    groups.set(id, values)
  }
  return groups
}

function buildArticles(database: MockDatabase): API.ArticleDetail[] {
  const categoryRelations = [...database.articleCategories].sort((a, b) => a.sortOrder - b.sortOrder)
  const tagRelations = [...database.articleTags].sort((a, b) => a.sortOrder - b.sortOrder)
  const categoriesByArticle = groupByArticle(categoryRelations, (item) => item.articleId, (item) => item.categorySlug)
  const tagsByArticle = groupByArticle(tagRelations, (item) => item.articleId, (item) => item.tagSlug)
  const categoryMap = new Map(database.categories.map((item) => [item.slug, item]))
  const tagMap = new Map(database.tags.map((item) => [item.slug, item]))

  return database.articles.map((article) => ({
    ...article,
    category: categoryMap.get(article.categorySlug)!,
    categories: (categoriesByArticle.get(article.id) || []).map((slug) => categoryMap.get(slug)!),
    tags: (tagsByArticle.get(article.id) || []).map((slug) => tagMap.get(slug)!),
  }))
}

function buildArchives(articles: API.ArticleSummary[]): API.ArchiveGroup[] {
  const groups = new Map<string, API.ArchiveGroup>()
  for (const article of articles) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: 'numeric',
    }).formatToParts(new Date(article.date))
    const year = Number(parts.find((part) => part.type === 'year')?.value)
    const month = Number(parts.find((part) => part.type === 'month')?.value)
    const key = `${year}-${month}`
    const group = groups.get(key) || { year, month, items: [] }
    group.items.push(article)
    groups.set(key, group)
  }
  return [...groups.values()]
}

function buildResponses(database: MockDatabase): MockResponses {
  const articles = buildArticles(database)
  const posts = articles.map(summarize)
  const search: API.SearchEntry[] = articles.map((article) => ({
    key: `${article.category.slug}/${article.slug}`,
    title: article.title,
    content: htmlToText(article.contentHtml),
  }))

  return {
    'site': database.site,
    'posts': posts,
    'categories': buildTaxonomy(
      database.categories,
      database.articleCategories.map((item) => item.categorySlug),
    ),
    'tags': buildTaxonomy(
      database.tags,
      database.articleTags.map((item) => item.tagSlug),
    ),
    'search': search,
    'archives': buildArchives(posts),
    'articles': articles,
  }
}

function createMiddleware(apiPrefix: string, getResponses: () => Promise<MockResponses>) {
  return async (request: IncomingMessage, response: ServerResponse, next: Next) => {
    if (request.method !== 'GET' || !request.url) return next()

    const pathname = new URL(request.url, 'http://localhost').pathname
    if (!pathname.startsWith(apiPrefix)) return next()

    const endpoint = pathname.slice(apiPrefix.length)
    const responses = await getResponses()
    if (!(endpoint in responses)) {
      response.statusCode = 404
      response.setHeader('Content-Type', 'application/json; charset=utf-8')
      response.end(JSON.stringify({ message: '接口不存在' }))
      return
    }

    response.statusCode = 200
    response.setHeader('Content-Type', 'application/json; charset=utf-8')
    response.setHeader('Cache-Control', 'no-store')
    response.end(JSON.stringify(responses[endpoint]))
  }
}

async function readJson<T>(fileName: string): Promise<T> {
  const filePath = fileURLToPath(new URL(`data/${fileName}`, import.meta.url))
  return JSON.parse(await readFile(filePath, 'utf8')) as T
}

async function loadDatabase(): Promise<MockDatabase> {
  const [site, categories, tags, articles, articleCategories, articleTags] = await Promise.all([
    readJson<API.SiteInfo>('site.json'),
    readJson<TaxonomyRecord[]>('categories.json'),
    readJson<TaxonomyRecord[]>('tags.json'),
    readJson<ArticleRecord[]>('articles.json'),
    readJson<ArticleCategoryRecord[]>('article_categories.json'),
    readJson<ArticleTagRecord[]>('article_tags.json'),
  ])
  return { site, categories, tags, articles, articleCategories, articleTags }
}

export function mockApiPlugin(): Plugin {
  const dataPaths = dataFileNames.map((fileName) => fileURLToPath(new URL(`data/${fileName}`, import.meta.url)))
  let cachedResponses: Promise<MockResponses> | null = null
  let baseApi: string = '/'

  function getResponses() {
    if (!cachedResponses) {
      cachedResponses = loadDatabase().then(buildResponses).catch((error: unknown) => {
        cachedResponses = null
        throw error
      })
    }
    return cachedResponses
  }

  function resetCache() {
    cachedResponses = null
  }

  return {
    name: 'vite-plugin-mock',
    configResolved(config) {
      const env = loadEnv(config.mode, config.envDir, '')
      baseApi = `${env.VITE_APP_BASE_API}/`
    },
    configureServer(server: ViteDevServer) {
      server.watcher.add(dataPaths)
      server.watcher.on('change', (file) => {
        if (dataPaths.includes(file)) resetCache()
      })
      server.middlewares.use(createMiddleware(baseApi, getResponses))
    },
    configurePreviewServer(server: PreviewServer) {
      server.middlewares.use(createMiddleware(baseApi, getResponses))
    },
    async generateBundle() {
      const responses = await getResponses()
      for (const [endpoint, data] of Object.entries(responses)) {
        this.emitFile({
          type: 'asset',
          fileName: `api/${endpoint}`,
          source: JSON.stringify(data),
        })
      }
    }
  }
}
