<template>
  <div class="loading-block" role="status" aria-label="正在加载">
    <span v-for="item in 3" :key="item" class="skeleton-card">
      <span class="skeleton-line skeleton-line--short" />
      <span class="skeleton-line skeleton-line--title" />
      <span class="skeleton-line" />
    </span>
  </div>
</template>
