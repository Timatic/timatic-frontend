import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getTimaticApi } from '~/utils/timaticApi'

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref({ defaultHourlyRate: null, descriptionIsOptionalWithTicket: false, subscription: null })

  // Only a hosted installation has a subscription; a self-hosted one shows no subscription screens
  const subscription = computed(() => settings.value.subscription ?? null)
  const isReadOnly = computed(() => subscription.value?.state === 'read_only')

  async function fetch () {
    const response = await getTimaticApi().$get('settings')
    settings.value = response.data.attributes
  }

  return { settings, subscription, isReadOnly, fetch }
})
