import { onMounted, ref } from 'vue'
import { getSiteInfo } from '@/api'

const site = ref<API.SiteInfo | null>(null)
const loading = ref(false)
const error = ref('')
let pendingRequest: Promise<API.SiteInfo> | null = null

export function useSite() {
  async function loadSite() {
    if (site.value || pendingRequest) {
      await pendingRequest
      return
    }

    loading.value = true
    error.value = ''
    pendingRequest = getSiteInfo()
      .then((data) => {
        site.value = data
      })
      .catch((reason: unknown) => {
        error.value = reason instanceof Error ? reason.message : '站点信息加载失败'
        throw reason
      })
      .finally(() => {
        loading.value = false
        pendingRequest = null
      })

    await pendingRequest
  }

  onMounted(() => {
    void loadSite().catch(() => undefined)
  })

  return { site, loading, error, loadSite }
}
