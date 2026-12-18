<template>
  <EntryModal
    :title=" $t('addActivity')"
    :time-end="endTime"
    :time-start="startTime"
    :customer="customer"
    :ticket-id="suggestion.ticket?.id ?? suggestion.ticketId"
    :ticket-number="suggestion.ticketNumber"
    :ticket-title="suggestion.ticket?.title"
    :ticket-url="suggestion.ticket?.url"
    :suggestion-id="suggestion.id"
    :date="date"
    :show-date-input="true"
    :settlement="settlement"
    :description="description"
    :budget="budget"
    :suggestion-blocks="stackedSuggestionBlocks"
    :minutes-spent="suggestion.minutesSpent"
    @close-modal="$emit('closeModal');"
    @entry-saved="onSubmit"
  />
</template>

<script setup>
import { ref, computed } from 'vue'
import EntryModal from './BaseEntryModal.vue'
import { useCustomersStore } from '~/stores/customers'
import { useBudgetsStore } from '~/stores/budgets'
import { useSuggestionsStore } from '~/stores/suggestions'

const props = defineProps({
  suggestion: {
    required: true,
    type: Object
  }
})

const emit = defineEmits(['closeModal', 'entrySaved'])

const customersStore = useCustomersStore()
const budgetsStore = useBudgetsStore()
const suggestionsStore = useSuggestionsStore()

const customer = ref(customersStore.getById(props.suggestion.customerId))
const budget = ref(budgetsStore.getById(props.suggestion.budgetId))

const suggestionBlocks = computed(() => props.suggestion.suggestionBlocks.sortBy(suggestionBlock => suggestionBlock.startedAt.valueOf()).all())
const stackedSuggestionBlocks = computed(() => suggestionBlocks.value.length > 1 ? suggestionBlocks.value : null)
const firstStartedAt = computed(() => suggestionBlocks.value[0].startedAt)

const startTime = computed(() => firstStartedAt.value.format('HH:mm'))
const endTime = computed(() => suggestionBlocks.value.at(-1).endedAt.format('HH:mm'))
const date = computed(() => firstStartedAt.value.clone().startOf('day'))
const settlement = computed(() => props.suggestion.suggestionBlocks.first().isInternal ? 'internal' : 'paid')
const description = computed(() => props.suggestion.suggestionBlocks.first().description)

function onSubmit ($event) {
  suggestionsStore.hide(props.suggestion.id)
  emit('entrySaved', $event)
  emit('closeModal')
}
</script>
