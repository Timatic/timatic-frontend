<template>
  <div>
    <div
      v-if="highlight"
      class="introduction-highlight fixed z-30 pointer-events-none rounded-lg"
      :style="{ top: highlight.top + 'px', left: highlight.left + 'px', width: highlight.width + 'px', height: highlight.height + 'px' }"
      aria-hidden="true"
    />

    <aside
      v-if="introductionStore.isOpen && step"
      class="fixed bottom-6 right-6 z-30 w-96 rounded-lg bg-white shadow-stack font-body text-page-title"
      :aria-label="$t('introduction.label')"
    >
      <div class="flex items-center justify-between border-b border-input-border px-5 py-3">
        <span class="text-sm text-label">
          {{ $t('introduction.label') }} · {{ $t('introduction.progress', { step: index + 1, total: steps.length }) }}
        </span>
        <div class="flex items-center gap-2 text-filter-text">
          <button
            type="button"
            class="hover:text-page-title"
            :title="$t('introduction.minimize')"
            :aria-label="$t('introduction.minimize')"
            @click="introductionStore.minimize()"
          >
            <ArrowDownIcon class="rotate-180" />
          </button>
          <button
            type="button"
            class="hover:text-page-title"
            :title="$t('introduction.close')"
            :aria-label="$t('introduction.close')"
            @click="introductionStore.close()"
          >
            <CloseIcon />
          </button>
        </div>
      </div>

      <div class="px-5 pt-4">
        <h2 class="text-lg font-bold leading-6">
          {{ $t(`introduction.${step.id}.title`) }}
        </h2>
        <p v-for="paragraph in step.paragraphs" :key="paragraph" class="mt-2 text-sm leading-5 text-label">
          {{ $t(paragraph, step.params ?? {}) }}
        </p>
        <ul v-if="step.list?.length" class="mt-2 list-disc pl-5 text-sm leading-6 text-label">
          <li v-for="item in step.list" :key="item">
            {{ $t(item) }}
          </li>
        </ul>
      </div>

      <div class="flex items-center justify-between gap-2 px-5 py-4">
        <button
          v-if="step.page && !isOnStepPage"
          type="button"
          class="flex items-center text-sm font-medium text-action-button"
          @click="router.push(step.page.path)"
        >
          {{ $t('introduction.open', { page: $t(step.page.label) }) }}
          <ArrowRightIcon class="w-5 h-5" />
        </button>
        <span v-else />
        <div class="flex gap-2">
          <button
            v-if="index > 0"
            type="button"
            class="h-10 rounded border border-input-border px-4 text-sm"
            @click="introductionStore.goTo(index - 1)"
          >
            {{ $t('introduction.previous') }}
          </button>
          <button
            type="button"
            class="h-10 rounded bg-action-button px-4 text-sm font-medium text-white"
            @click="isLastStep ? introductionStore.close() : introductionStore.goTo(index + 1)"
          >
            {{ $t(isLastStep ? 'introduction.finish' : 'introduction.next') }}
          </button>
        </div>
      </div>
    </aside>

    <button
      v-else-if="introductionStore.isMinimized"
      type="button"
      class="fixed bottom-6 right-6 z-30 flex items-center gap-2 rounded-full bg-white px-4 py-2 shadow-stack font-body text-sm text-page-title"
      :aria-label="$t('introduction.restore')"
      @click="introductionStore.restore()"
    >
      <LightningIcon class="w-5 h-5 text-action-button" />
      {{ $t('introduction.label') }} {{ index + 1 }}/{{ steps.length }}
    </button>
  </div>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useIntroductionStore } from '~/stores/introduction'
import { useSettingsStore } from '~/stores/settings'
import { useUsersStore } from '~/stores/users'
import { introductionSteps } from '~/utils/introductionSteps'
import ArrowDownIcon from '~/assets/svg/arrow-down.svg'
import ArrowRightIcon from '~/assets/svg/arrow-right-small.svg'
import CloseIcon from '~/assets/svg/close.svg'
import LightningIcon from '~/assets/svg/lightning.svg'

/**
 * Tips that walk someone through the app without taking it over: a panel in a corner instead of an
 * overlay, so every page stays usable while it is open. The highlight around the element a step is
 * about lets clicks through, and a step about another page offers a link to it rather than
 * navigating by itself.
 *
 * An installation opens it for whoever has not seen it yet by setting `opensIntroduction` in
 * GET settings, like the demo does. Everywhere, the user menu opens it again.
 */

const HIGHLIGHT_PADDING = 6

const route = useRoute()
const router = useRouter()
const introductionStore = useIntroductionStore()
const settingsStore = useSettingsStore()
const usersStore = useUsersStore()

const steps = computed(() => introductionSteps({
  can: usersStore.can,
  teamId: usersStore.getCurrentUser.teamId,
  entryLockDate: usersStore.entryLockDate
}))
const index = computed(() => Math.min(introductionStore.stepIndex, steps.value.length - 1))
const step = computed(() => steps.value[index.value])
const isLastStep = computed(() => index.value === steps.value.length - 1)

const isOnStepPage = computed(() => {
  const page = step.value.page
  if (!page) {
    return true
  }

  return page.path === '/' ? route.path === '/' : withTrailingSlash(route.path).startsWith(page.path)
})

watch(() => usersStore.getCurrentUser.id, (userId) => {
  if (userId) {
    introductionStore.loadFor(userId)
  }
}, { immediate: true })

watch(() => [introductionStore.userId, settingsStore.settings.opensIntroduction], ([userId, opensIntroduction]) => {
  if (userId && opensIntroduction) {
    introductionStore.openIfUnseen()
  }
}, { immediate: true })

/**
 * The element a step points at moves with scrolling, resizing and whatever the page renders, so the
 * highlight follows it every frame for as long as the tips are open.
 */
const highlight = ref(null)
let frame = null

function followTarget () {
  const box = targetElement()?.getBoundingClientRect()
  const next = box
    ? {
        top: box.top - HIGHLIGHT_PADDING,
        left: box.left - HIGHLIGHT_PADDING,
        width: box.width + 2 * HIGHLIGHT_PADDING,
        height: box.height + 2 * HIGHLIGHT_PADDING
      }
    : null

  if (!isSameBox(next, highlight.value)) {
    highlight.value = next
  }

  frame = requestAnimationFrame(followTarget)
}

function targetElement () {
  for (const target of step.value?.targets ?? []) {
    const element = document.querySelector(`[data-intro="${target}"]`)

    if (element?.getClientRects().length) {
      return element
    }
  }

  return null
}

function isSameBox (one, other) {
  return one === other || (one !== null && other !== null &&
    ['top', 'left', 'width', 'height'].every(side => Math.round(one[side]) === Math.round(other[side])))
}

watch(() => introductionStore.isOpen, (isOpen) => {
  cancelAnimationFrame(frame)
  highlight.value = null

  if (isOpen) {
    followTarget()
  }
}, { immediate: true })

onBeforeUnmount(() => cancelAnimationFrame(frame))

function withTrailingSlash (path) {
  return path.endsWith('/') ? path : path + '/'
}
</script>

<style scoped>
.introduction-highlight {
  box-shadow: 0 0 0 2px #5BB46F;
  animation: introduction-pulse 1.6s ease-out infinite;
}

@keyframes introduction-pulse {
  0% { box-shadow: 0 0 0 2px #5BB46F, 0 0 0 2px rgba(91, 180, 111, 0.45); }
  100% { box-shadow: 0 0 0 2px #5BB46F, 0 0 0 12px rgba(91, 180, 111, 0); }
}

@media (prefers-reduced-motion: reduce) {
  .introduction-highlight {
    animation: none;
  }
}
</style>
