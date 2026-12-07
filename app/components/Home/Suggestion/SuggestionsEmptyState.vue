<template>
  <div class="flex flex-col items-center justify-center text-center font-bold text-bar-icon">
    <template v-if="done">
      <suggestions-done-icon class="mb-6" />
      <p>{{ $t('suggestionsDone') }}</p>
    </template>
    <template v-else>
      <no-suggestions-icon class="mb-6" />
      <p>{{ $t('noSuggestionsYet') }}</p>
      <p>{{ $t('noSuggestionsYetHint') }}</p>
    </template>
  </div>
</template>

<script setup>
import NoSuggestionsIcon from '~/assets/svg/no-suggestions.svg'
import SuggestionsDoneIcon from '~/assets/svg/suggestions-done.svg'

defineProps({
  // Hours were booked from the day's suggestions, so they have been worked through rather than never collected
  done: {
    type: Boolean,
    default: false
  }
})
</script>
