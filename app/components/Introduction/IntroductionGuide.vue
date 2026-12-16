<template>
  <div>
    <aside
      v-if="introductionStore.isOpen && step"
      ref="panel"
      class="fixed z-30 w-96 rounded-lg border border-input-border bg-white shadow-stack font-body text-page-title"
      :class="{ 'bottom-6 right-6': !placement }"
      :style="placement ? { top: placement.top + 'px', left: placement.left + 'px' } : null"
      :aria-label="$t('introduction.label')"
    >
      <div
        v-if="placement"
        class="introduction-arrow"
        :class="'introduction-arrow-' + placement.side"
        :style="placement.arrow"
        aria-hidden="true"
      />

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
          v-if="step.targets?.length && !isShownOnPage"
          type="button"
          class="flex items-center text-sm font-medium text-action-button"
          @click="showOnPage"
        >
          {{ isOnStepPage ? $t('introduction.showOnPage') : $t('introduction.showOn', { page: $t(step.page.label) }) }}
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
import { useAdminMenu } from '~/utils/adminMenu'
import { introductionSteps } from '~/utils/introductionSteps'
import ArrowDownIcon from '~/assets/svg/arrow-down.svg'
import ArrowRightIcon from '~/assets/svg/arrow-right-small.svg'
import CloseIcon from '~/assets/svg/close.svg'
import LightningIcon from '~/assets/svg/lightning.svg'

/**
 * Tips that walk someone through the app without taking it over. The panel waits in a corner, so
 * every page stays usable while it is open. Only when asked to show a tip on the page does it move
 * next to the element the tip is about, with an arrow pointing at it; from then on it follows the
 * tips on that page, and returns to its corner for a tip about another one.
 *
 * An installation opens it for whoever has not seen it yet by setting `opensIntroduction` in
 * GET settings, like the demo does. Everywhere, the user menu opens it again.
 */

/** Room between the panel and its element, which the arrow bridges. */
const GAP = 14
/** The least distance between the panel and the edge of the window. */
const MARGIN = 8
/** How close the arrow may come to a corner of the panel. */
const ARROW_INSET = 20
/** How long a page that was just opened gets to render the element of its tip. */
const TARGET_WAIT = 3000

const route = useRoute()
const router = useRouter()
const introductionStore = useIntroductionStore()
const settingsStore = useSettingsStore()
const usersStore = useUsersStore()
const adminMenu = useAdminMenu()

const steps = computed(() => introductionSteps({
  can: usersStore.can,
  teamId: usersStore.getCurrentUser.teamId,
  entryLockDate: usersStore.entryLockDate,
  hasAdminMenu: adminMenu.value.length > 0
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

const panel = ref(null)
const isShownOnPage = ref(false)
const placement = ref(null)
let waitingSince = null
let frame = null

function showOnPage () {
  isShownOnPage.value = true
  waitingSince = performance.now()

  if (!isOnStepPage.value) {
    router.push(step.value.page.path)
  }
}

watch(() => step.value?.id, () => {
  if (isShownOnPage.value && step.value.targets?.length && isOnStepPage.value) {
    waitingSince = performance.now()
  } else {
    isShownOnPage.value = false
  }
})

watch(() => introductionStore.isOpen && isShownOnPage.value, (follows) => {
  cancelAnimationFrame(frame)
  placement.value = null

  if (follows) {
    followTarget()
  } else {
    isShownOnPage.value = false
  }
})

onBeforeUnmount(() => cancelAnimationFrame(frame))

/**
 * The element moves with scrolling, resizing and whatever its page renders, so the panel follows it
 * every frame. Once the element is gone, because someone went to another page, the panel goes back
 * to its corner.
 */
function followTarget () {
  const element = isOnStepPage.value ? targetElement() : null

  if (!element) {
    placement.value = null

    if (waitingSince === null || performance.now() - waitingSince > TARGET_WAIT) {
      isShownOnPage.value = false
      return
    }
  } else if (panel.value) {
    if (waitingSince !== null) {
      waitingSince = null
      element.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }

    const next = placementBeside(element, panel.value)
    if (!isSamePlacement(next, placement.value)) {
      placement.value = next
    }
  }

  frame = requestAnimationFrame(followTarget)
}

function targetElement () {
  for (const target of step.value?.targets ?? []) {
    const element = document.querySelector(`[data-intro="${target}"]`)
    const box = element?.getBoundingClientRect()

    if (box?.width && box.height) {
      return element
    }
  }

  return null
}

/**
 * The first side of the element with room for the whole panel: below, above, right, left. The arrow
 * aims at the middle of what the element shows rather than of its box, since a heading can be a
 * wide block around a short word, and only the part of the element inside the window counts.
 */
function placementBeside (element, panelElement) {
  const box = visiblePart(element.getBoundingClientRect())
  const aim = visiblePart(contentBox(element) ?? box)
  const aimX = (aim.left + aim.right) / 2
  const aimY = (aim.top + aim.bottom) / 2
  const width = panelElement.offsetWidth
  const height = panelElement.offsetHeight

  const sides = {
    bottom: { top: box.bottom + GAP, left: aimX - width / 2, fits: box.bottom + GAP + height <= window.innerHeight - MARGIN },
    top: { top: box.top - GAP - height, left: aimX - width / 2, fits: box.top - GAP - height >= MARGIN },
    right: { top: aimY - height / 2, left: box.right + GAP, fits: box.right + GAP + width <= window.innerWidth - MARGIN },
    left: { top: aimY - height / 2, left: box.left - GAP - width, fits: box.left - GAP - width >= MARGIN }
  }
  const side = Object.keys(sides).find(name => sides[name].fits) ?? 'bottom'
  const top = clamp(sides[side].top, MARGIN, window.innerHeight - height - MARGIN)
  const left = clamp(sides[side].left, MARGIN, window.innerWidth - width - MARGIN)

  return {
    side,
    top: Math.round(top),
    left: Math.round(left),
    arrow: side === 'bottom' || side === 'top'
      ? { left: Math.round(clamp(aimX - left, ARROW_INSET, width - ARROW_INSET)) + 'px' }
      : { top: Math.round(clamp(aimY - top, ARROW_INSET, height - ARROW_INSET)) + 'px' }
  }
}

function contentBox (element) {
  const range = document.createRange()
  range.selectNodeContents(element)
  const box = range.getBoundingClientRect()

  return box.width && box.height ? box : null
}

function visiblePart (box) {
  return {
    top: Math.max(box.top, 0),
    left: Math.max(box.left, 0),
    bottom: Math.min(box.bottom, window.innerHeight),
    right: Math.min(box.right, window.innerWidth)
  }
}

function isSamePlacement (one, other) {
  return one?.side === other?.side && one?.top === other?.top && one?.left === other?.left &&
    one?.arrow.left === other?.arrow.left && one?.arrow.top === other?.arrow.top
}

function clamp (value, min, max) {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

function withTrailingSlash (path) {
  return path.endsWith('/') ? path : path + '/'
}
</script>

<style scoped>
/* A square turned on its point, half outside the panel, with the panel's border on its outer sides */
.introduction-arrow {
  position: absolute;
  width: 14px;
  height: 14px;
  background-color: #FFFFFF;
  border: 1px solid #D4DDE7;
  transform: rotate(45deg);
}

.introduction-arrow-bottom {
  top: -8px;
  margin-left: -7px;
  border-right: none;
  border-bottom: none;
}

.introduction-arrow-top {
  bottom: -8px;
  margin-left: -7px;
  border-left: none;
  border-top: none;
}

.introduction-arrow-right {
  left: -8px;
  margin-top: -7px;
  border-top: none;
  border-right: none;
}

.introduction-arrow-left {
  right: -8px;
  margin-top: -7px;
  border-bottom: none;
  border-left: none;
}
</style>
