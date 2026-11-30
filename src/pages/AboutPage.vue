<script setup lang="ts">
import { useSite } from '@/composables/useSite'

const { site } = useSite()
</script>

<template>
  <main class="page-layout secondary-page">
    <div class="secondary-page__column">
      <header class="page-heading">
        <p class="page-heading__eyebrow">About</p>
        <h1>关于我</h1>
      </header>
      <section class="about-card">
        <div class="about-card__avatar">{{ site?.title?.slice(0, 1) || 'H' }}</div>
        <h2>你好，我是 strr0 ~</h2>
        <p>记录、复习、分享。这里整理 Java 面试中的高频问题与技术笔记。</p>
      </section>
    </div>
  </main>
</template>
