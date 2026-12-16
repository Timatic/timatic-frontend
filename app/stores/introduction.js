import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import tips from '~/assets/tips.json'
import { useUsersStore } from '~/stores/users'

export const useIntroductionStore = defineStore('introduction', () => {
  const usersStore = useUsersStore()
  const readTipIds = ref([])
  const isMinimized = ref(false)
  const requestedPage = ref(null)

  const storageKey = computed(() => usersStore.getCurrentUser.id ? 'timatic.introduction.' + usersStore.getCurrentUser.id : null)

  watch(storageKey, (key) => {
    const saved = readSaved(key)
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

  function markRead (pageTips) {
    readTipIds.value = [...new Set([...readTipIds.value, ...pageTips.map(tip => tip.id)])]
  }

  function markUnread (pageTips) {
    const ids = pageTips.map(tip => tip.id)
    readTipIds.value = readTipIds.value.filter(id => !ids.includes(id))
  }

  function showTipsOf (page) {
    markUnread(tipsOf(page))
    requestedPage.value = page
    isMinimized.value = false
  }

  return { isMinimized, requestedPage, tipsOf, isRead, markRead, markUnread, showTipsOf }
})

function readSaved (key) {
  try {
    return JSON.parse(window.localStorage.getItem(key)) ?? {}
  } catch {
    return {}
  }
}
