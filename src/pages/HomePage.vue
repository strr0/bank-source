<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getArticles, getCategories, getTags } from '@/api'
import ArticleCard from '@/components/ArticleCard.vue'
import ErrorState from '@/components/ErrorState.vue'
import HomeSidebar from '@/components/HomeSidebar.vue'
import LoadingBlock from '@/components/LoadingBlock.vue'
import Pagination from '@/components/Pagination.vue'

const route = useRoute()
const router = useRouter()
const articles = ref<API.ArticleSummary[]>([])
const categories = ref<API.TaxonomyItem[]>([])
const tags = ref<API.TaxonomyItem[]>([])
const pagination = ref<API.PaginatedArticles | null>(null)
const loading = ref(true)
const error = ref('')
let controller: AbortController | null = null

function currentPage() {
  const page = Number.parseInt(String(route.query.page || '1'), 10)
  return Number.isInteger(page) && page > 0 ? page : 1
}

async function loadPage() {
  controller?.abort()
  controller = new AbortController()
  loading.value = true
  error.value = ''
  try {
    const [articleData, categoryData, tagData] = await Promise.all([
      getArticles({ page: currentPage(), pageSize: 8, signal: controller.signal }),
      getCategories(controller.signal),
      getTags(controller.signal),
    ])
    articles.value = articleData.items
    pagination.value = articleData
    categories.value = categoryData
    tags.value = tagData
  } catch (reason) {
    if (reason instanceof DOMException && reason.name === 'AbortError') return
    error.value = reason instanceof Error ? reason.message : '文章加载失败'
  } finally {
    if (!controller?.signal.aborted) loading.value = false
  }
}

function changePage(page: number) {
  void router.push({ path: '/', query: page === 1 ? {} : { page: String(page) } })
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

watch(() => route.query.page, loadPage, { immediate: true })
onBeforeUnmount(() => controller?.abort())
</script>

<template>
  <div class="page-layout page-layout--home">
    <main class="article-list">
      <LoadingBlock v-if="loading" />
      <ErrorState v-else-if="error" :message="error" @retry="loadPage" />
      <template v-else>
        <ArticleCard v-for="article in articles" :key="`${article.category.slug}/${article.slug}`" :article="article" />
        <Pagination
          v-if="pagination"
          :page="pagination.page"
          :total-pages="pagination.totalPages"
          @change="changePage"
        />
      </template>
    </main>
    <HomeSidebar :categories="categories" :tags="tags" :loading="loading" />
  </div>
</template>
