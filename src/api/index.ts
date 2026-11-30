import { apiRequest } from './http'

let postsRequest: Promise<API.ArticleSummary[]> | null = null
let searchRequest: Promise<API.SearchEntry[]> | null = null
let articleDetailsRequest: Promise<API.ArticleDetail[]> | null = null

function getPostSummaries() {
  if (!postsRequest) {
    postsRequest = apiRequest<API.ArticleSummary[]>('/posts').catch((error: unknown) => {
      postsRequest = null
      throw error
    })
  }
  return postsRequest
}

function getSearchIndex() {
  if (!searchRequest) {
    searchRequest = apiRequest<API.SearchEntry[]>('/search').catch((error: unknown) => {
      searchRequest = null
      throw error
    })
  }
  return searchRequest
}

function getArticleDetails() {
  if (!articleDetailsRequest) {
    articleDetailsRequest = apiRequest<API.ArticleDetail[]>('/articles').catch((error: unknown) => {
      articleDetailsRequest = null
      throw error
    })
  }
  return articleDetailsRequest
}

export function getSiteInfo(signal?: AbortSignal) {
  return apiRequest<API.SiteInfo>('/site', signal)
}

export function getCategories(signal?: AbortSignal) {
  return apiRequest<API.TaxonomyItem[]>('/categories', signal)
}

export function getTags(signal?: AbortSignal) {
  return apiRequest<API.TaxonomyItem[]>('/tags', signal)
}

export async function getArticles({ page = 1, pageSize = 8, category, tag, keyword, signal }: API.ArticleQuery = {}) {
  let articles = await getPostSummaries()
  signal?.throwIfAborted()

  if (category) {
    const normalized = category.toLowerCase()
    articles = articles.filter((article) =>
      article.categories.some((item) => item.slug.toLowerCase() === normalized || item.name.toLowerCase() === normalized),
    )
  }

  if (tag) {
    const normalized = tag.toLowerCase()
    articles = articles.filter((article) =>
      article.tags.some((item) => item.slug.toLowerCase() === normalized || item.name.toLowerCase() === normalized),
    )
  }

  if (keyword?.trim()) {
    const keywords = keyword.toLowerCase().split(/\s+/).filter(Boolean)
    const searchIndex = await getSearchIndex()
    signal?.throwIfAborted()
    const matchingKeys = new Set(
      searchIndex
        .filter((entry) => keywords.every((item) => `${entry.title}\n${entry.content}`.toLowerCase().includes(item)))
        .map((entry) => entry.key),
    )
    articles = articles.filter((article) => matchingKeys.has(`${article.category.slug}/${article.slug}`))
  }

  const total = articles.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const currentPage = Math.min(Math.max(1, page), totalPages)
  const start = (currentPage - 1) * pageSize
  return {
    items: articles.slice(start, start + pageSize),
    page: currentPage,
    pageSize,
    total,
    totalPages,
  } satisfies API.PaginatedArticles
}

export function getArchives(signal?: AbortSignal) {
  return apiRequest<API.ArchiveGroup[]>('/archives', signal)
}

export async function getArticle(categorySlug: string, slug: string, signal?: AbortSignal) {
  const articles = await getArticleDetails()
  signal?.throwIfAborted()
  const article = articles.find(
    (item) => item.category.slug === categorySlug && item.slug === slug,
  )
  if (!article) throw new Error('文章不存在')
  return article
}

export async function getArticleNeighbors(categorySlug: string, slug: string, signal?: AbortSignal) {
  const articles = await getArticleDetails()
  signal?.throwIfAborted()
  const index = articles.findIndex(
    (item) => item.category.slug === categorySlug && item.slug === slug,
  )
  if (index < 0) throw new Error('文章不存在')

  return {
    previous: articles[index + 1] || null,
    next: articles[index - 1] || null,
  } satisfies API.ArticleNeighbors
}
