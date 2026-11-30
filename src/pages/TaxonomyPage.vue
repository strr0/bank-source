<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { getArticles, getCategories, getTags } from '@/api'
import ArticleCard from '@/components/ArticleCard.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingBlock from '@/components/LoadingBlock.vue'
import Pagination from '@/components/Pagination.vue'
import { taxonomyColor } from '@/utils/taxonomy'

const props = defineProps<{ type: 'categories' | 'tags' }>()
const route = useRoute()
const taxonomy = ref<API.TaxonomyItem[]>([])
const articles = ref<API.ArticleSummary[]>([])
const pagination = ref<API.PaginatedArticles | null>(null)
const loading = ref(true)
const error = ref('')
let controller: AbortController | null = null

const title = computed(() => (props.type === 'categories' ? '分类' : '标签'))
const selected = computed(() => taxonomy.value.find((item) => item.slug === route.params.slug))

function pageNumber() {
  const page = Number.parseInt(String(route.query.page || '1'), 10)
  return Number.isInteger(page) && page > 0 ? page : 1
}

async function load() {
  controller?.abort()
  controller = new AbortController()
  loading.value = true
  error.value = ''
  try {
    const taxonomyData = await (props.type === 'categories' ? getCategories(controller.signal) : getTags(controller.signal))
    taxonomy.value = taxonomyData
    if (route.params.slug) {
      const filter = props.type === 'categories' ? { category: String(route.params.slug) } : { tag: String(route.params.slug) }
      const articleData = await getArticles({ ...filter, page: pageNumber(), pageSize: 8, signal: controller.signal })
      articles.value = articleData.items
      pagination.value = articleData
    } else {
      articles.value = []
      pagination.value = null
    }
  } catch (reason) {
    if (reason instanceof DOMException && reason.name === 'AbortError') return
    error.value = reason instanceof Error ? reason.message : '数据加载失败'
  } finally {
    if (!controller?.signal.aborted) loading.value = false
  }
}

watch(() => [props.type, route.params.slug, route.query.page], load, { immediate: true })
onBeforeUnmount(() => controller?.abort())
</script>

<template>
  <main class="page-layout secondary-page">
    <div class="secondary-page__column">
      <header class="page-heading">
        <p class="page-heading__eyebrow">{{ type === 'categories' ? 'Categories' : 'Tags' }}</p>
        <h1>{{ selected?.name || title }}</h1>
        <p v-if="selected">{{ selected.count }} 篇文章</p>
      </header>

      <LoadingBlock v-if="loading" />
      <ErrorState v-else-if="error" :message="error" @retry="load" />
      <template v-else>
        <div v-if="selected" class="taxonomy-detail">
          <RouterLink class="back-link" :to="type === 'categories' ? '/categories/' : '/tags/'">
            <span>←</span> 返回全部{{ title }}
          </RouterLink>
          <div class="article-list">
            <ArticleCard v-for="article in articles" :key="`${article.category.slug}/${article.slug}`" :article="article" />
          </div>
          <Pagination v-if="pagination" :page="pagination.page" :total-pages="pagination.totalPages" @change="$router.push({ query: { page: String($event) } })" />
        </div>
        <div v-else class="taxonomy-grid">
          <RouterLink
            v-for="item in taxonomy"
            :key="item.slug"
            class="taxonomy-card"
            :to="`/${type}/${encodeURIComponent(item.slug)}/`"
          >
            <span class="taxonomy-card__icon" :style="taxonomyColor(item.name)">
              <span>{{ item.name.slice(0, 1) }}</span>
            </span>
            <strong>{{ item.name }}</strong>
            <small>{{ item.count }} 篇文章</small>
          </RouterLink>
        </div>
      </template>
    </div>
  </main>
</template>
