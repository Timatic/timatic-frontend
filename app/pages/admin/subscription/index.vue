<template>
  <AdminPage>
    <div class="text-2xl leading-8 font-bold">
      {{ $t('admin.subscription.title') }}
    </div>
    <p class="text-label pb-6">
      {{ $t('admin.subscription.intro') }}
    </p>

    <div v-if="subscription" class="flex flex-wrap gap-4">
      <div class="flex-1 min-w-[220px] bg-white rounded-lg shadow-standard p-6">
        <div class="flex justify-between items-center">
          <span class="text-sm text-label">{{ $t('admin.subscription.plan') }}</span>
          <span class="inline-block bg-avatar rounded px-2 text-sm">{{ $t(`admin.subscription.states.${subscription.state}`) }}</span>
        </div>
        <div class="text-2xl font-bold text-table-title pt-1">
          {{ subscription.plan ? $t(`admin.subscription.plans.${subscription.plan}`, subscription.plan) : '—' }}
        </div>
        <div v-if="trialEndsAt" class="text-sm text-label pt-1">
          {{ $t('admin.subscription.trialEndsOn', { date: trialEndsAt.format('D MMMM YYYY') }) }}
        </div>
      </div>

      <div class="flex-1 min-w-[220px] bg-white rounded-lg shadow-standard p-6">
        <span class="text-sm text-label">{{ $t('admin.subscription.activeThisMonth') }}</span>
        <div class="text-2xl font-bold text-table-title pt-1">
          {{ activeThisMonth ?? '—' }}
        </div>
        <NuxtLink v-if="usersStore.can('usage.read')" to="/admin/usage/" class="text-sm font-medium text-action-button">
          {{ $t('admin.subscription.seeWho') }}
        </NuxtLink>
      </div>
    </div>
  </AdminPage>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import moment from 'moment'
import { useSettingsStore } from '~/stores/settings'
import { useUsageStore } from '~/stores/usage'
import { useUsersStore } from '~/stores/users'

useHead({ title: 'Subscription - Timatic' })

const settingsStore = useSettingsStore()
const usageStore = useUsageStore()
const usersStore = useUsersStore()

const subscription = computed(() => settingsStore.subscription)
const trialEndsAt = computed(() => subscription.value?.trialEndsAt ? moment(subscription.value.trialEndsAt) : null)
const activeThisMonth = computed(() => usageStore.totals.at(-1)?.activeUsers)

onMounted(() => {
  if (usersStore.can('usage.read')) {
    usageStore.fetchTotals(1)
  }
})
</script>
