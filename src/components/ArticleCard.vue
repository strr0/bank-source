<script setup lang="ts">
import { taxonomyColor } from '@/utils/taxonomy'
import Icon from './Icon.vue'

defineProps<{ article: API.ArticleSummary }>()

const dateFormatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  weekday: 'long',
  timeZone: 'Asia/Shanghai',
})
</script>

<template>
  <article class="article-card">
    <div class="article-card__header">
      <RouterLink
        class="category-badge"
        :to="`/categories/${encodeURIComponent(article.category.slug)}/`"
        :style="taxonomyColor(article.category.name)"
      >
        {{ article.category.name }}
      </RouterLink>
    </div>
    <h2 class="article-card__title">
      <RouterLink :to="`/posts/${encodeURIComponent(article.category.slug)}/${encodeURIComponent(article.slug)}/`">
        {{ article.title }}
      </RouterLink>
    </h2>
    <div class="article-card__meta">
      <span><Icon name="calendar" :size="16" />{{ dateFormatter.format(new Date(article.date)) }}</span>
      <span><Icon name="clock" :size="16" />阅读时长: {{ article.readingTime }} 分钟</span>
    </div>
  </article>
</template>
