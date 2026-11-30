<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import Icon from './Icon.vue'

const props = defineProps<{
  open: boolean
  site: API.SiteInfo | null
  siteLoading: boolean
  siteError: string
  dark: boolean
}>()
const emit = defineEmits<{
  'update:open': [value: boolean]
  'load-site': []
  'toggle-theme': []
}>()
const route = useRoute()
const isMobile = ref(false)
let mobileQuery: MediaQueryList | null = null

const navigation = [
  { label: '首页', path: '/', icon: 'home' },
  { label: '归档', path: '/archives/', icon: 'archives' },
  { label: '分类', path: '/categories/', icon: 'categories' },
  { label: '标签', path: '/tags/', icon: 'tag' },
  { label: '搜索', path: '/search/', icon: 'search' },
  { label: '关于', path: '/about/', icon: 'user' },
]

function isActive(path: string) {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}

function close() {
  emit('update:open', false)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') close()
}

function syncViewport(event: MediaQueryListEvent) {
  isMobile.value = event.matches
}

watch(
  () => props.open,
  (open) => {
    document.body.classList.toggle('menu-open', open)
  },
)

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  mobileQuery = window.matchMedia('(max-width: 760px)')
  isMobile.value = mobileQuery.matches
  mobileQuery.addEventListener('change', syncViewport)
})
onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  mobileQuery?.removeEventListener('change', syncViewport)
  document.body.classList.remove('menu-open')
})
</script>

<template>
  <button v-if="open" class="sidebar-backdrop" type="button" aria-label="关闭菜单" @click="close" />
  <aside class="app-sidebar" :class="{ 'is-open': open }" :inert="isMobile && !open" :aria-hidden="isMobile && !open">
    <button class="sidebar-close" type="button" aria-label="关闭菜单" @click="close">
      <Icon name="close" />
    </button>

    <header class="site-header">
      <h1><RouterLink to="/" @click="close">{{ site?.title || '加载中…' }}</RouterLink></h1>
      <p v-if="siteLoading" class="site-subtitle site-subtitle--loading"><span /></p>
      <p v-else-if="site" class="site-subtitle">{{ site.subtitle }}</p>
      <p v-else class="site-subtitle">记录、复习、分享</p>
      <button v-if="siteError" class="site-retry" type="button" @click="emit('load-site')">
        <Icon name="refresh" :size="14" /> 重新加载站点信息
      </button>
    </header>

    <a v-if="site?.githubUrl" class="github-link" :href="site.githubUrl" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
      <Icon name="github" :size="23" />
    </a>

    <nav class="main-nav" aria-label="主导航">
      <RouterLink v-for="item in navigation" :key="item.path" :to="item.path" :aria-current="isActive(item.path) ? 'page' : undefined" @click="close">
        <Icon :name="item.icon" :size="19" />
        <span>{{ item.label }}</span>
      </RouterLink>
    </nav>

    <div class="sidebar-settings">
      <button type="button" @click="emit('toggle-theme')">
        <Icon :name="dark ? 'moon' : 'sun'" :size="19" />
        <span>{{ dark ? '暗色模式' : '亮色模式' }}</span>
        <!-- <span class="theme-state">{{ dark ? '开' : '关' }}</span> -->
      </button>
    </div>
  </aside>
</template>
