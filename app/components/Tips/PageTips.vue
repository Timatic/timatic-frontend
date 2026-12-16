<template>
  <div v-if="isOpen">
    <button
      v-if="tipsStore.isMinimized"
      type="button"
      class="fixed bottom-6 right-6 z-30 flex items-center gap-2 rounded-full bg-white px-4 py-2 shadow-stack font-body text-sm text-page-title"
      :aria-label="$t('tips.restore')"
      @click="tipsStore.isMinimized = false"
    >
      <LightningIcon class="w-5 h-5 text-action-button" />
      {{ $t('tips.label') }} {{ pageTips.indexOf(tip) + 1 }}/{{ pageTips.length }}
    </button>

    <VDropdown
      v-else-if="target"
      :key="tip.id"
      shown
      no-auto-focus
      :placement="tip.placement ?? 'bottom'"
      popper-class="!z-30"
      :triggers="[]"
      :auto-hide="false"
      :distance="8"
      :overflow-padding="8"
      :reference-node="() => target"
    >
      <template #popper>
        <TipCard :tip="tip" :page-tips="pageTips" />
      </template>
    </VDropdown>

    <TipCard
      v-else
      class="fixed bottom-6 right-6 z-30 rounded-lg border border-input-border bg-white shadow-stack"
      :tip="tip"
      :page-tips="pageTips"
      :can-show-on-page="Boolean(tip.target)"
      @show-on-page="isShownOnPage = true"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from '#app'
import { useRouteBaseName } from '#i18n'
import LightningIcon from '~/assets/svg/lightning.svg'
import { useSettingsStore } from '~/stores/settings'
import { useTipsStore } from '~/stores/tips'
import { useUsersStore } from '~/stores/users'

const route = useRoute()
const getRouteBaseName = useRouteBaseName()
const settingsStore = useSettingsStore()
const tipsStore = useTipsStore()
const usersStore = useUsersStore()

const isShownOnPage = ref(false)

const page = computed(() => getRouteBaseName(route))
const pageTips = computed(() => tipsStore.tipsOf(page.value))
const tip = computed(() => pageTips.value.find(pageTip => !tipsStore.isRead(pageTip)))
const isOpen = computed(() => Boolean(usersStore.getCurrentUser.id && tip.value) &&
  (settingsStore.settings.opensIntroduction || tipsStore.requestedPage === page.value))
const target = computed(() => isShownOnPage.value && tip.value
  ? document.querySelector(`[data-tip="${tip.value.target}"]`)
  : null)

watch(page, () => {
  isShownOnPage.value = false
})

watch(target, element => element?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
</script>
