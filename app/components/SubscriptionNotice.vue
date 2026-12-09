<template>
  <div
    v-if="isVisible"
    class="border-t"
    :class="style.bar"
    role="status"
  >
    <div class="page-margins page-width flex items-center gap-4 px-8 py-2">
      <span class="flex-1 text-sm text-table-title">{{ subscription.notice }}</span>
      <NuxtLink
        v-if="canManage"
        to="/admin/subscription/"
        class="text-sm font-medium py-1 px-4 rounded"
        :class="style.button"
      >
        {{ $t('subscriptionNotice.manage') }}
      </NuxtLink>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useSettingsStore } from '~/stores/settings'
import { useUsersStore } from '~/stores/users'

const settingsStore = useSettingsStore()
const usersStore = useUsersStore()

const styles = {
  info: { bar: 'bg-avatar border-input-border', button: 'bg-action-button text-white' },
  warning: { bar: 'bg-info-background border-alert', button: 'bg-white border border-input-border text-table-title' },
  critical: { bar: 'bg-red-50 border-warning', button: 'bg-warning text-white' }
}

const subscription = computed(() => settingsStore.subscription)
const canManage = computed(() => usersStore.can('subscription.update'))
const style = computed(() => styles[subscription.value?.noticeLevel] ?? styles.info)

// Being read-only affects everyone; the other notices concern only whoever manages the subscription
const isVisible = computed(() => Boolean(subscription.value?.notice) && (canManage.value || settingsStore.isReadOnly))
</script>
