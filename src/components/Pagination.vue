<script setup lang="ts">
import { computed, ref } from 'vue'
import Icon from './Icon.vue'

const props = defineProps<{ page: number; totalPages: number }>()
const emit = defineEmits<{ change: [page: number] }>()
const jumpPage = ref('')
const error = ref('')

const visiblePages = computed(() => {
  const pages = new Set([1, props.totalPages, props.page - 1, props.page, props.page + 1])
  if (props.page <= 3) [2, 3, 4].forEach((page) => pages.add(page))
  if (props.page >= props.totalPages - 2) [props.totalPages - 3, props.totalPages - 2, props.totalPages - 1].forEach((page) => pages.add(page))
  return [...pages].filter((page) => page >= 1 && page <= props.totalPages).sort((a, b) => a - b)
})

function goToPage(page: number) {
  if (page >= 1 && page <= props.totalPages && page !== props.page) emit('change', page)
}

function jump() {
  const page = Number(jumpPage.value)
  error.value = ''
  if (!Number.isInteger(page) || page < 1 || page > props.totalPages) {
    error.value = `请输入 1 到 ${props.totalPages} 之间的页码`
    return
  }
  goToPage(page)
}
</script>

<template>
  <nav v-if="totalPages > 1" class="pagination" aria-label="文章分页">
    <button class="pagination__arrow" type="button" :disabled="page === 1" aria-label="上一页" @click="goToPage(page - 1)">
      <Icon name="chevronLeft" :size="18" />
    </button>
    <template v-for="(item, index) in visiblePages" :key="item">
      <span v-if="index > 0 && item - visiblePages[index - 1] > 1" class="pagination__ellipsis">…</span>
      <button
        class="pagination__page"
        :class="{ 'is-active': item === page }"
        type="button"
        :aria-current="item === page ? 'page' : undefined"
        @click="goToPage(item)"
      >
        {{ item }}
      </button>
    </template>
    <button class="pagination__arrow" type="button" :disabled="page === totalPages" aria-label="下一页" @click="goToPage(page + 1)">
      <Icon name="chevronRight" :size="18" />
    </button>
    <form class="pagination__jump" @submit.prevent="jump">
      <label for="jump-page">跳转到</label>
      <input id="jump-page" v-model="jumpPage" type="number" min="1" :max="totalPages" inputmode="numeric" />
      <button type="submit">跳转</button>
      <span v-if="error" class="pagination__error" role="alert">{{ error }}</span>
    </form>
  </nav>
</template>
