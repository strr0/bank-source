<script setup lang="ts">
import { ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AppSidebar from '@/components/AppSidebar.vue'
import Icon from '@/components/Icon.vue'
import { useSite } from '@/composables/useSite'
import { useTheme } from '@/composables/useTheme'

const route = useRoute()
const { site, loading: siteLoading, error: siteError, loadSite } = useSite()
const { theme, toggleTheme } = useTheme()
const menuOpen = ref(false)

watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false
    window.scrollTo({ top: 0 })
  },
)

function retrySite() {
  void loadSite().catch(() => undefined)
}

watch(
  [site, () => route.meta.title],
  () => {
    document.title = site.value?.title || 'BANK'
    if (route.meta.title) document.title = `${String(route.meta.title)} - ${site.value?.title || 'BANK'}`
  },
  { immediate: true },
)
</script>

<template>
  <header class="mobile-header">
    <button type="button" aria-label="打开菜单" @click="menuOpen = true"><Icon name="menu" :size="23" /></button>
    <RouterLink to="/">{{ site?.title || 'BANK' }}</RouterLink>
    <button type="button" :aria-label="theme === 'dark' ? '切换亮色模式' : '切换暗色模式'" @click="toggleTheme">
      <Icon :name="theme === 'dark' ? 'moon' : 'sun'" :size="21" />
    </button>
  </header>

  <AppSidebar
    v-model:open="menuOpen"
    :site="site"
    :site-loading="siteLoading"
    :site-error="siteError"
    :dark="theme === 'dark'"
    @load-site="retrySite"
    @toggle-theme="toggleTheme"
  />

  <div class="app-main">
    <RouterView />
    <footer class="site-footer">
      <p>© {{ new Date().getFullYear() }} {{ site?.title || 'BANK' }}</p>
      <p>Vue 构建 · 设计参考 <a href="https://github.com/CaiJimmy/hugo-theme-stack" target="_blank" rel="noopener noreferrer">Stack</a></p>
    </footer>
  </div>
</template>
