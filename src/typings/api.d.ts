declare namespace API {
  type SiteInfo = {
    title: string
    subtitle: string
    description?: string
    githubUrl?: string
  }

  type TaxonomyItem = {
    name: string
    slug: string
    count: number
  }

  type ArticleSummary = {
    title: string
    slug: string
    category: TaxonomyItem
    categories: TaxonomyItem[]
    tags: TaxonomyItem[]
    date: string
    readingTime: number
  }

  type ArticleDetail = ArticleSummary & {
    contentHtml: string
  }

  type ArticleNeighbors = {
    previous: ArticleSummary | null
    next: ArticleSummary | null
  }

  type PaginatedArticles = {
    items: ArticleSummary[]
    page: number
    pageSize: number
    total: number
    totalPages: number
  }

  type ArchiveGroup = {
    year: number
    month: number
    items: ArticleSummary[]
  }

  type ArticleQuery = {
    page?: number
    pageSize?: number
    category?: string
    tag?: string
    keyword?: string
    signal?: AbortSignal
  }

  type SearchEntry = {
    key: string
    title: string
    content: string
  }
}
