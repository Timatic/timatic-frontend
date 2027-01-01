<template>
  <base-modal
    :title="budgetType.id ? $t('admin.budgetTypes.edit', { name: budgetType.title }) : $t('admin.budgetTypes.create')"
    width="w-1/2"
    :api-error="error"
    @close-modal="$emit('closeModal')"
    @submit-modal="submit"
  >
    <template #content>
      <div class="w-full mb-4">
        <VeeField v-slot="{ errors }" name="title" rules="required" :model-value="attributes.title">
          <label for="title" class="text-sm leading-5 pb-2">{{ $t('admin.budgetTypes.name') }} *</label>
          <input
            id="title"
            v-model="attributes.title"
            type="text"
            class="w-full border border-input-border rounded h-8 px-2 mb-4"
            :class="errors.length > 0 ? 'invalid' : ''"
          >
        </VeeField>

        <label for="default-title" class="text-sm leading-5 pb-2">{{ $t('admin.budgetTypes.defaultTitle') }}</label>
        <input
          id="default-title"
          v-model="attributes.defaultTitle"
          type="text"
          class="w-full border border-input-border rounded h-8 px-2 mb-4"
        >

        <p v-if="isLocked" id="financial-settings-locked" class="text-sm text-filter-text mb-4">
          {{ $t('admin.budgetTypes.financialSettingsLocked') }}
        </p>

        <fieldset class="mb-4" :disabled="isLocked" :aria-describedby="isLocked ? 'financial-settings-locked' : null">
          <legend class="text-sm leading-5 pb-2">
            {{ $t('admin.budgetTypes.renewalFrequencies') }}
          </legend>
          <label v-for="frequency in ['monthly', 'yearly']" :key="frequency" class="flex items-center leading-6">
            <input v-model="attributes.renewalFrequencies" type="checkbox" :value="frequency" class="mr-2">
            {{ $t(frequency) }}
          </label>
          <p class="text-sm text-filter-text">
            {{ $t('admin.budgetTypes.renewalFrequenciesHelp') }}
          </p>
        </fieldset>

        <div v-if="attributes.renewalFrequencies.length > 0" class="mb-4">
          <label class="flex items-center leading-6">
            <input v-model="attributes.unusedHoursExpire" type="checkbox" class="mr-2" :disabled="isLocked" aria-describedby="unused-hours-help">
            {{ $t('admin.budgetTypes.unusedHoursExpire') }}
          </label>
          <p id="unused-hours-help" class="text-sm text-filter-text">
            {{ $t('admin.budgetTypes.unusedHoursExpireHelp') }}
          </p>
        </div>

        <fieldset class="mb-4">
          <legend class="text-sm leading-5 pb-2">
            {{ $t('admin.budgetTypes.fields') }}
          </legend>
          <label v-for="field in FIELDS" :key="field" class="flex items-center leading-6">
            <input v-model="attributes[field]" type="checkbox" class="mr-2" :disabled="isLocked && field === 'hasTotalPrice'">
            {{ $t('admin.budgetTypes.' + field) }}
          </label>
        </fieldset>

        <label v-if="budgetType.id" class="flex items-center leading-6">
          <input v-model="attributes.isArchived" type="checkbox" class="mr-2">
          {{ $t('admin.budgetTypes.isArchived') }}
        </label>
      </div>
    </template>
  </base-modal>
</template>

<script setup>
import { ref } from 'vue'
import { getTimaticApi } from '~/utils/timaticApi'

const FIELDS = ['hasTotalPrice', 'hasContractId', 'hasSupervisor', 'hasChangeTicket', 'ticketIsRequired']

const props = defineProps({
  budgetType: { type: Object, required: true }
})

const emit = defineEmits(['closeModal', 'saved'])

const attributes = ref({
  title: props.budgetType.title ?? '',
  defaultTitle: props.budgetType.defaultTitle ?? '',
  renewalFrequencies: [...(props.budgetType.renewalFrequencies ?? [])],
  unusedHoursExpire: props.budgetType.unusedHoursExpire ?? false,
  hasTotalPrice: props.budgetType.hasTotalPrice ?? true,
  hasContractId: props.budgetType.hasContractId ?? false,
  hasSupervisor: props.budgetType.hasSupervisor ?? false,
  hasChangeTicket: props.budgetType.hasChangeTicket ?? false,
  ticketIsRequired: props.budgetType.ticketIsRequired ?? false,
  isArchived: props.budgetType.isArchived ?? false
})
const error = ref(null)
const isLocked = props.budgetType.financialSettingsLocked ?? false

async function submit () {
  error.value = null
  const data = { type: 'budgetTypes', attributes: { ...attributes.value, defaultTitle: attributes.value.defaultTitle || null } }
  try {
    if (props.budgetType.id) {
      await getTimaticApi().$patch('budget-types/' + props.budgetType.id, { data })
    } else {
      await getTimaticApi().$post('budget-types', { data })
    }
    emit('saved')
  } catch (e) {
    error.value = e
  }
}
</script>
