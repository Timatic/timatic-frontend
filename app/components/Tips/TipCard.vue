<template>
  <aside class="w-96 font-body text-page-title" :aria-label="$t('tips.label')">
    <div class="flex items-center justify-between border-b border-input-border px-5 py-3">
      <span class="text-sm text-label">
        {{ $t('tips.label') }} · {{ $t('tips.progress', { number: index + 1, total: pageTips.length }) }}
      </span>
      <div class="flex items-center gap-2 text-filter-text">
        <button
          type="button"
          class="hover:text-page-title"
          :title="$t('tips.minimize')"
          :aria-label="$t('tips.minimize')"
          @click="tipsStore.isMinimized = true"
        >
          <ArrowDownIcon class="rotate-180" />
        </button>
        <button
          type="button"
          class="hover:text-page-title"
          :title="$t('tips.close')"
          :aria-label="$t('tips.close')"
          @click="tipsStore.markRead(pageTips)"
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

    <div class="flex items-center gap-2 px-5 py-4">
      <button
        v-if="canShowOnPage"
        type="button"
        class="flex items-center text-sm font-medium text-action-button"
        @click="$emit('showOnPage')"
      >
        {{ $t('tips.showOnPage') }}
        <ArrowRightIcon class="w-5 h-5" />
      </button>
      <button
        v-if="index > 0"
        type="button"
        class="ml-auto h-10 rounded border border-input-border px-4 text-sm"
        @click="tipsStore.markUnread([pageTips[index - 1]])"
      >
        {{ $t('tips.previous') }}
      </button>
      <button
        type="button"
        class="h-10 rounded bg-action-button px-4 text-sm font-medium text-white"
        :class="{ 'ml-auto': index === 0 }"
        @click="tipsStore.markRead([tip])"
      >
        {{ $t(index === pageTips.length - 1 ? 'tips.finish' : 'tips.next') }}
      </button>
    </div>
  </aside>
</template>

<script setup>
import { computed } from 'vue'
import ArrowDownIcon from '~/assets/svg/arrow-down.svg'
import ArrowRightIcon from '~/assets/svg/arrow-right-small.svg'
import CloseIcon from '~/assets/svg/close.svg'
import { useTipsStore } from '~/stores/tips'

const props = defineProps({
  tip: { type: Object, required: true },
  pageTips: { type: Array, required: true },
  canShowOnPage: { type: Boolean, default: false }
})
defineEmits(['showOnPage'])

const tipsStore = useTipsStore()

const index = computed(() => props.pageTips.indexOf(props.tip))
</script>
