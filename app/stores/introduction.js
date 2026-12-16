import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'

const STORAGE_PREFIX = 'timatic.introduction.'

/**
 * How far someone got with the introduction, kept per user in this browser. A colleague who signs
 * in on the same machine, or a demo visitor who switches to another user, starts their own.
 *
 * `unseen` is the only status that lets an installation open the introduction by itself; once it
 * was closed, only the user menu brings it back.
 */
export const useIntroductionStore = defineStore('introduction', () => {
  const userId = ref(null)
  const status = ref('unseen')
  const stepIndex = ref(0)

  const isOpen = computed(() => status.value === 'open')
  const isMinimized = computed(() => status.value === 'minimized')

  function loadFor (id) {
    const saved = readSaved(id)

    userId.value = id
    status.value = saved.status ?? 'unseen'
    stepIndex.value = saved.stepIndex ?? 0
  }

  function openIfUnseen () {
    if (status.value === 'unseen') {
      status.value = 'open'
    }
  }

  function start () {
    stepIndex.value = 0
    status.value = 'open'
  }

  function minimize () {
    status.value = 'minimized'
  }

  function restore () {
    status.value = 'open'
  }

  function close () {
    status.value = 'closed'
  }

  function goTo (index) {
    stepIndex.value = index
  }

  watch([status, stepIndex], () => {
    if (userId.value) {
      window.localStorage.setItem(STORAGE_PREFIX + userId.value, JSON.stringify({
        status: status.value,
        stepIndex: stepIndex.value
      }))
    }
  })

  return { userId, status, stepIndex, isOpen, isMinimized, loadFor, openIfUnseen, start, minimize, restore, close, goTo }
})

function readSaved (userId) {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_PREFIX + userId)) ?? {}
  } catch {
    return {}
  }
}
