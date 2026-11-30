<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getArticles } from '@/api'
import ArticleCard from '@/components/ArticleCard.vue'
import ErrorState from '@/components/ErrorState.vue'
import Icon from '@/components/Icon.vue'
import LoadingBlock from '@/components/LoadingBlock.vue'
import Pagination from '@/components/Pagination.vue'

const route = useRoute()
const router = useRouter()
const keyword = ref(String(route.query.keyword || ''))
const searchKeyword = computed(() => String(route.query.keyword || '').trim())
const articles = ref<API.ArticleSummary[]>([])
const pagination = ref<API.PaginatedArticles | null>(null)
const loading = ref(false)
const error = ref('')
let controller: AbortController | null = null
const reload = ref(0)

watch(
  () => route.query.keyword,
  (value) => {
    keyword.value = String(value || '')
  },
)

watch(
  () => [route.query.keyword, route.query.page, reload.value],
  async () => {
    controller?.abort()
    const query = String(route.query.keyword || '').trim()
    articles.value = []
    pagination.value = null
    error.value = ''
    if (!query) {
      loading.value = false
      return
    }

    controller = new AbortController()
    loading.value = true
    const page = Math.max(1, Number.parseInt(String(route.query.page || '1'), 10) || 1)
    try {
      const data = await getArticles({ keyword: query, page, pageSize: 8, signal: controller.signal })
      articles.value = data.items
      pagination.value = data
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === 'AbortError') return
      error.value = reason instanceof Error ? reason.message : '搜索失败'
    } finally {
      if (!controller?.signal.aborted) loading.value = false
    }
  },
  { immediate: true },
)

function search() {
  const value = keyword.value.trim()
  void router.push({ path: '/search/', query: value ? { keyword: value } : {} })
}

onBeforeUnmount(() => controller?.abort())
</script>

<template>
  <main class="page-layout secondary-page">
    <div class="secondary-page__column">
      <header class="page-heading">
        <p class="page-heading__eyebrow">Search</p>
        <h1>搜索</h1>
        <p>在文章标题、分类和标签中查找内容</p>
      </header>

      <form class="search-page-form" role="search" @submit.prevent="search">
        <Icon name="search" :size="21" />
        <input v-model="keyword" type="search" placeholder="输入关键词..." autocomplete="off" aria-label="搜索关键词" />
        <button class="button button--primary" type="submit">搜索</button>
      </form>

      <LoadingBlock v-if="loading" />
      <ErrorState v-else-if="error" :message="error" @retry="reload++" />
      <template v-else-if="pagination">
        <p class="search-summary">“{{ searchKeyword }}” 共找到 {{ pagination.total }} 个结果</p>
        <div v-if="articles.length" class="article-list">
          <ArticleCard v-for="article in articles" :key="`${article.category.slug}/${article.slug}`" :article="article" />
          <Pagination :page="pagination.page" :total-pages="pagination.totalPages" @change="$router.push({ query: { keyword: searchKeyword, page: String($event) } })" />
        </div>
        <div v-else class="empty-state">
          <Icon name="search" :size="32" />
          <h2>没有找到相关文章</h2>
          <p>试试更短的关键词，或按分类和标签浏览。</p>
        </div>
      </template>
    </div>
  </main>
</template>
