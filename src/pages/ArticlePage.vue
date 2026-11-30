<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import DOMPurify from 'dompurify'
import { getArticle, getArticleNeighbors } from '@/api'
import { useSite } from '@/composables/useSite'
import ErrorState from '@/components/ErrorState.vue'
import Icon from '@/components/Icon.vue'
import LoadingBlock from '@/components/LoadingBlock.vue'
import { taxonomyColor } from '@/utils/taxonomy'

const route = useRoute()
const { site } = useSite()
const article = ref<API.ArticleDetail | null>(null)
const previousArticle = ref<API.ArticleSummary | null>(null)
const nextArticle = ref<API.ArticleSummary | null>(null)
const loading = ref(true)
const error = ref('')
const answersHidden = ref(false)
const revealed = ref(false)
let controller: AbortController | null = null

const contentHtml = computed(() => DOMPurify.sanitize(article.value?.contentHtml || ''))
const answerVisible = computed(() => !answersHidden.value || revealed.value)
const formattedDate = computed(() =>
  article.value
    ? new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long', timeZone: 'Asia/Shanghai' }).format(new Date(article.value.date))
    : '',
)

function articlePath(item: API.ArticleSummary) {
  return `/posts/${encodeURIComponent(item.category.slug)}/${encodeURIComponent(item.slug)}/`
}

watch([article, site], ([currentArticle, currentSite]) => {
  if (currentArticle) document.title = `${currentArticle.title} - ${currentSite?.title || 'BANK'}`
})

function readPreference() {
  try {
    answersHidden.value = localStorage.getItem('stack-show-answer') === 'hidden'
  } catch {
    answersHidden.value = false
  }
  revealed.value = false
}

function toggleAnswerVisibility() {
  if (answerVisible.value) {
    if (answersHidden.value) {
      revealed.value = false
      return
    }
    answersHidden.value = true
    try {
      localStorage.setItem('stack-show-answer', 'hidden')
    } catch {
      // 当前会话仍可使用答案遮罩。
    }
    return
  }
  revealed.value = true
}

async function load() {
  controller?.abort()
  controller = new AbortController()
  loading.value = true
  error.value = ''
  article.value = null
  previousArticle.value = null
  nextArticle.value = null
  readPreference()
  try {
    const categorySlug = String(route.params.categorySlug)
    const slug = String(route.params.slug)
    const [currentArticle, neighbors] = await Promise.all([
      getArticle(categorySlug, slug, controller.signal),
      getArticleNeighbors(categorySlug, slug, controller.signal),
    ])
    article.value = currentArticle
    previousArticle.value = neighbors.previous
    nextArticle.value = neighbors.next
  } catch (reason) {
    if (reason instanceof DOMException && reason.name === 'AbortError') return
    error.value = reason instanceof Error ? reason.message : '文章加载失败'
  } finally {
    if (!controller?.signal.aborted) loading.value = false
  }
}

watch(() => [route.params.categorySlug, route.params.slug], load, { immediate: true })
onBeforeUnmount(() => controller?.abort())
</script>

<template>
  <main class="page-layout article-page">
    <div class="article-page__column">
      <RouterLink class="back-link" to="/"><Icon name="arrowLeft" :size="17" />返回首页</RouterLink>
      <LoadingBlock v-if="loading" />
      <ErrorState v-else-if="error" :message="error" @retry="load" />
      <article v-else-if="article" class="article-detail">
        <header class="article-detail__header">
          <RouterLink class="category-badge" :to="`/categories/${encodeURIComponent(article.category.slug)}/`" :style="taxonomyColor(article.category.name)">
            {{ article.category.name }}
          </RouterLink>
          <h1>{{ article.title }}</h1>
          <div class="article-detail__meta">
            <span><Icon name="calendar" :size="16" />{{ formattedDate }}</span>
            <span><Icon name="clock" :size="16" />阅读时长: {{ article.readingTime }} 分钟</span>
            <button
              type="button"
              aria-controls="article-answer"
              :aria-expanded="answerVisible"
              @click="toggleAnswerVisibility"
            >
              <Icon :name="answerVisible ? 'eyeOff' : 'eye'" :size="16" />{{ answerVisible ? '隐藏答案' : '显示答案' }}
            </button>
          </div>
        </header>

        <div id="article-answer" class="article-content" :class="{ 'is-masked': !answerVisible }">
          <div
            class="article-content__body prose"
            v-html="contentHtml"
            :aria-hidden="!answerVisible"
            :inert="!answerVisible"
          />
          <div v-if="!answerVisible" class="answer-mask">
            <button class="button button--primary" type="button" @click="revealed = true">
              <Icon name="eye" :size="18" />点击查看答案
            </button>
          </div>
        </div>

        <footer v-if="article.tags.length" class="article-detail__tags">
          <Icon name="tag" :size="17" />
          <RouterLink v-for="tag in article.tags" :key="tag.slug" :to="`/tags/${encodeURIComponent(tag.slug)}/`">{{ tag.name }}</RouterLink>
        </footer>

        <nav v-if="previousArticle || nextArticle" class="article-navigation" aria-label="文章导航">
          <RouterLink
            v-if="previousArticle"
            class="article-navigation__item article-navigation__item--previous"
            :to="articlePath(previousArticle)"
            rel="prev"
          >
            <span><Icon name="chevronLeft" :size="16" />上一篇</span>
            <strong>{{ previousArticle.title }}</strong>
          </RouterLink>
          <RouterLink
            v-if="nextArticle"
            class="article-navigation__item article-navigation__item--next"
            :to="articlePath(nextArticle)"
            rel="next"
          >
            <span>下一篇<Icon name="chevronRight" :size="16" /></span>
            <strong>{{ nextArticle.title }}</strong>
          </RouterLink>
        </nav>
      </article>
    </div>
  </main>
</template>
