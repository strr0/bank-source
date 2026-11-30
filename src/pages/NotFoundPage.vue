<script setup lang="ts">
import Icon from '@/components/Icon.vue'
</script>

<template>
  <main class="content-page not-found">
    <span class="not-found__code">404</span>
    <h1>页面不存在</h1>
    <p>你访问的页面可能已被移动或删除。</p>
    <RouterLink class="button button--primary" to="/"><Icon name="home" :size="18" />返回首页</RouterLink>
  </main>
</template>
