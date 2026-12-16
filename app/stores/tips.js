import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import tips from '~/assets/tips-en.json'
import { useUsersStore } from '~/stores/users'

export const useTipsStore = defineStore('tips', () => {
  const usersStore = useUsersStore()
  const readTipIds = ref([])
  const isMinimized = ref(false)
  const requestedPage = ref(null)

  const storageKey = computed(() => usersStore.getCurrentUser.id ? 'timatic.tips.' + usersStore.getCurrentUser.id : null)

  watch(storageKey, (key) => {
    const saved = JSON.parse(window.localStorage.getItem(key)) ?? {}
    readTipIds.value = saved.readTipIds ?? []
    isMinimized.value = saved.isMinimized ?? false
    requestedPage.value = null
  }, { immediate: true })

  watch([readTipIds, isMinimized], () => {
    if (storageKey.value) {
      window.localStorage.setItem(storageKey.value, JSON.stringify({ readTipIds: readTipIds.value, isMinimized: isMinimized.value }))
    }
  })

  function tipsOf (page) {
    return tips.filter(tip => tip.page === page &&
      (!tip.can || usersStore.can(tip.can)) &&
      (!tip.cannot || !usersStore.can(tip.cannot)))
  }

  function isRead (tip) {
    return readTipIds.value.includes(tip.id)
  }

  function markRead (readTips) {
    readTipIds.value = [...readTipIds.value, ...readTips.map(tip => tip.id)]
  }

  function markUnread (unreadTips) {
    readTipIds.value = readTipIds.value.filter(id => !unreadTips.some(tip => tip.id === id))
  }

  function showTipsOf (page) {
    markUnread(tipsOf(page))
    requestedPage.value = page
    isMinimized.value = false
  }

  return { isMinimized, requestedPage, tipsOf, isRead, markRead, markUnread, showTipsOf }
})
