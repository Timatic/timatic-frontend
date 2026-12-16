<template>
  <div>
    <aside
      v-if="isOpen && !introductionStore.isMinimized"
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
          {{ $t('introduction.label') }} · {{ $t('introduction.progress', { tip: tipNumber, total: pageTips.length }) }}
        </span>
        <div class="flex items-center gap-2 text-filter-text">
          <button
            type="button"
            class="hover:text-page-title"
            :title="$t('introduction.minimize')"
            :aria-label="$t('introduction.minimize')"
            @click="introductionStore.isMinimized = true"
          >
            <ArrowDownIcon class="rotate-180" />
          </button>
          <button
            type="button"
            class="hover:text-page-title"
            :title="$t('introduction.close')"
            :aria-label="$t('introduction.close')"
            @click="introductionStore.markRead(pageTips)"
          >
            <CloseIcon />
          </button>
        </div>
      </div>

      <div class="px-5 pt-4">
        <h2 class="text-lg font-bold leading-6">
          {{ tip.title }}
        </h2>
        <p class="mt-2 text-sm leading-5 text-label">
          {{ tip.text }}
        </p>
      </div>

      <div class="flex items-center justify-between gap-2 px-5 py-4">
        <button
          v-if="tip.target && !isShownOnPage"
          type="button"
          class="flex items-center text-sm font-medium text-action-button"
          @click="isShownOnPage = true"
        >
          {{ $t('introduction.showOnPage') }}
          <ArrowRightIcon class="w-5 h-5" />
        </button>
        <span v-else />
        <div class="flex gap-2">
          <button
            v-if="tipNumber > 1"
            type="button"
            class="h-10 rounded border border-input-border px-4 text-sm"
            @click="introductionStore.markUnread([pageTips[tipNumber - 2]])"
          >
            {{ $t('introduction.previous') }}
          </button>
          <button
            type="button"
            class="h-10 rounded bg-action-button px-4 text-sm font-medium text-white"
            @click="introductionStore.markRead([tip])"
          >
            {{ $t(tipNumber === pageTips.length ? 'introduction.finish' : 'introduction.next') }}
          </button>
        </div>
      </div>
    </aside>

    <button
      v-else-if="isOpen"
      type="button"
      class="fixed bottom-6 right-6 z-30 flex items-center gap-2 rounded-full bg-white px-4 py-2 shadow-stack font-body text-sm text-page-title"
      :aria-label="$t('introduction.restore')"
      @click="introductionStore.isMinimized = false"
    >
      <LightningIcon class="w-5 h-5 text-action-button" />
      {{ $t('introduction.label') }} {{ tipNumber }}/{{ pageTips.length }}
    </button>
  </div>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { useRouteBaseName } from '#i18n'
import { useIntroductionStore } from '~/stores/introduction'
import { useSettingsStore } from '~/stores/settings'
import { useUsersStore } from '~/stores/users'
import ArrowDownIcon from '~/assets/svg/arrow-down.svg'
import ArrowRightIcon from '~/assets/svg/arrow-right-small.svg'
import CloseIcon from '~/assets/svg/close.svg'
import LightningIcon from '~/assets/svg/lightning.svg'

const ARROW_GAP = 14
const WINDOW_MARGIN = 8
const ARROW_CORNER_INSET = 20

const route = useRoute()
const getRouteBaseName = useRouteBaseName()
const introductionStore = useIntroductionStore()
const settingsStore = useSettingsStore()
const usersStore = useUsersStore()

const page = computed(() => getRouteBaseName(route))
const pageTips = computed(() => introductionStore.tipsOf(page.value))
const tip = computed(() => pageTips.value.find(pageTip => !introductionStore.isRead(pageTip)))
const tipNumber = computed(() => pageTips.value.indexOf(tip.value) + 1)
const isOpen = computed(() => Boolean(usersStore.getCurrentUser.id && tip.value) &&
  (settingsStore.settings.opensIntroduction || introductionStore.requestedPage === page.value))

const panel = ref(null)
const isShownOnPage = ref(false)
const placement = ref(null)
let followedElement = null
let frame = null

watch(page, () => {
  isShownOnPage.value = false
})

watch(() => isOpen.value && !introductionStore.isMinimized && isShownOnPage.value, (isFollowing) => {
  cancelAnimationFrame(frame)
  placement.value = null
  followedElement = null

  if (isFollowing) {
    followTarget()
  }
})

onBeforeUnmount(() => cancelAnimationFrame(frame))

function followTarget () {
  const element = targetElement(tip.value?.target)

  if (element && element !== followedElement) {
    element.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }
  followedElement = element

  const next = element && panel.value ? placementBeside(element, panel.value) : null
  if (!isSamePlacement(next, placement.value)) {
    placement.value = next
  }

  frame = requestAnimationFrame(followTarget)
}

function targetElement (target) {
  const element = target ? document.querySelector(`[data-intro="${target}"]`) : null
  const box = element?.getBoundingClientRect()

  return box?.width && box.height ? element : null
}

function placementBeside (element, panelElement) {
  const box = visiblePart(element.getBoundingClientRect())
  const content = visiblePart(contentBox(element) ?? box)
  const contentCenterX = (content.left + content.right) / 2
  const contentCenterY = (content.top + content.bottom) / 2
  const width = panelElement.offsetWidth
  const height = panelElement.offsetHeight

  const sides = {
    bottom: { top: box.bottom + ARROW_GAP, left: contentCenterX - width / 2, fits: box.bottom + ARROW_GAP + height <= window.innerHeight - WINDOW_MARGIN },
    top: { top: box.top - ARROW_GAP - height, left: contentCenterX - width / 2, fits: box.top - ARROW_GAP - height >= WINDOW_MARGIN },
    right: { top: contentCenterY - height / 2, left: box.right + ARROW_GAP, fits: box.right + ARROW_GAP + width <= window.innerWidth - WINDOW_MARGIN },
    left: { top: contentCenterY - height / 2, left: box.left - ARROW_GAP - width, fits: box.left - ARROW_GAP - width >= WINDOW_MARGIN }
  }
  const side = Object.keys(sides).find(name => sides[name].fits) ?? 'bottom'
  const top = clamp(sides[side].top, WINDOW_MARGIN, window.innerHeight - height - WINDOW_MARGIN)
  const left = clamp(sides[side].left, WINDOW_MARGIN, window.innerWidth - width - WINDOW_MARGIN)

  return {
    side,
    top: Math.round(top),
    left: Math.round(left),
    arrow: side === 'bottom' || side === 'top'
      ? { left: Math.round(clamp(contentCenterX - left, ARROW_CORNER_INSET, width - ARROW_CORNER_INSET)) + 'px' }
      : { top: Math.round(clamp(contentCenterY - top, ARROW_CORNER_INSET, height - ARROW_CORNER_INSET)) + 'px' }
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
</script>

<style scoped>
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
