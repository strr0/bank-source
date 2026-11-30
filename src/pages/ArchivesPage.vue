<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { getArchives } from '@/api'
import ErrorState from '@/components/ErrorState.vue'
import LoadingBlock from '@/components/LoadingBlock.vue'

const groups = ref<API.ArchiveGroup[]>([])
const loading = ref(true)
const error = ref('')
let controller: AbortController | null = null

async function load() {
  controller?.abort()
  controller = new AbortController()
  loading.value = true
  error.value = ''
  try {
    groups.value = await getArchives(controller.signal)
  } catch (reason) {
    if (reason instanceof DOMException && reason.name === 'AbortError') return
    error.value = reason instanceof Error ? reason.message : '归档加载失败'
  } finally {
    if (!controller?.signal.aborted) loading.value = false
  }
}

load()
onBeforeUnmount(() => controller?.abort())
</script>

<template>
  <main class="page-layout secondary-page">
    <div class="secondary-page__column">
      <header class="page-heading">
        <p class="page-heading__eyebrow">Archives</p>
        <h1>归档</h1>
        <p v-if="!loading && !error">共 {{ groups.reduce((total, group) => total + group.items.length, 0) }} 篇文章</p>
      </header>

      <LoadingBlock v-if="loading" />
      <ErrorState v-else-if="error" :message="error" @retry="load" />
      <div v-else class="archive-list">
        <section v-for="group in groups" :key="`${group.year}-${group.month}`" class="archive-group">
          <h2><span>{{ group.year }}</span> 年 {{ group.month }} 月</h2>
          <div class="archive-group__items">
            <RouterLink
              v-for="article in group.items"
              :key="article.slug"
              :to="`/posts/${encodeURIComponent(article.category.slug)}/${encodeURIComponent(article.slug)}/`"
            >
              <time :datetime="article.date">{{ new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit', timeZone: 'Asia/Shanghai' }).format(new Date(article.date)) }}</time>
              <span>{{ article.title }}</span>
              <small>{{ article.category.name }}</small>
            </RouterLink>
          </div>
        </section>
      </div>
    </div>
  </main>
</template>
