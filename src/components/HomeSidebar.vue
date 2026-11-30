<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { taxonomyColor } from '@/utils/taxonomy'
import Icon from './Icon.vue'

const props = defineProps<{ categories: API.TaxonomyItem[]; tags: API.TaxonomyItem[]; loading: boolean }>()
const router = useRouter()
const keyword = ref('')
const displayedCategories = computed(() => props.categories.slice(0, 12))
const displayedTags = computed(() => props.tags.slice(0, 12))

function search() {
  const value = keyword.value.trim()
  void router.push(value ? { path: '/search/', query: { keyword: value } } : { path: '/search/' })
}
</script>

<template>
  <aside class="home-sidebar">
    <form class="widget search-widget" role="search" @submit.prevent="search">
      <label class="sr-only" for="sidebar-search">搜索文章</label>
      <input id="sidebar-search" v-model="keyword" type="search" placeholder="搜索" autocomplete="off" />
      <button type="submit" aria-label="搜索"><Icon name="search" :size="19" /></button>
    </form>

    <section class="widget">
      <h2 class="widget__title"><RouterLink to="/categories/">分类</RouterLink></h2>
      <div v-if="loading" class="taxonomy-list taxonomy-list--loading">
        <span v-for="item in 6" :key="item" class="skeleton-line" />
      </div>
      <div v-else class="taxonomy-list">
        <RouterLink
          v-for="category in displayedCategories"
          :key="category.slug"
          :to="`/categories/${encodeURIComponent(category.slug)}/`"
          :style="taxonomyColor(category.name)"
        >
          {{ category.name }}
        </RouterLink>
      </div>
    </section>

    <section class="widget">
      <h2 class="widget__title"><RouterLink to="/tags/">标签云</RouterLink></h2>
      <div v-if="loading" class="tag-cloud tag-cloud--loading">
        <span v-for="item in 6" :key="item" class="skeleton-line" />
      </div>
      <div v-else class="tag-cloud">
        <RouterLink v-for="tag in displayedTags" :key="tag.slug" :to="`/tags/${encodeURIComponent(tag.slug)}/`">
          {{ tag.name }}
        </RouterLink>
      </div>
    </section>
  </aside>
</template>
