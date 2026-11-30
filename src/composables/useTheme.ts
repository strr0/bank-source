import { onMounted, onUnmounted, ref } from 'vue'

type Theme = 'light' | 'dark' | 'auto'
const STORAGE_KEY = 'bank-color-scheme'
const theme = ref<Theme>('auto')
const systemDark = ref(false)
let mediaQuery: MediaQueryList | null = null

function applyTheme() {
  const dark = theme.value === 'dark' || (theme.value === 'auto' && systemDark.value)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}

function syncSystemTheme(event: MediaQueryListEvent) {
  systemDark.value = event.matches
  applyTheme()
}

export function useTheme() {
  function setTheme(next: Theme) {
    theme.value = next
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // 隐私模式下 localStorage 可能不可用，当前会话仍可切换主题。
    }
    applyTheme()
  }

  function toggleTheme() {
    const currentlyDark = document.documentElement.dataset.theme === 'dark'
    setTheme(currentlyDark ? 'light' : 'dark')
  }

  onMounted(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved === 'light' || saved === 'dark' || saved === 'auto') theme.value = saved
    } catch {
      // 使用默认主题。
    }
    mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    systemDark.value = mediaQuery.matches
    mediaQuery.addEventListener('change', syncSystemTheme)
    applyTheme()
  })

  onUnmounted(() => {
    mediaQuery?.removeEventListener('change', syncSystemTheme)
  })

  return { theme, setTheme, toggleTheme }
}
