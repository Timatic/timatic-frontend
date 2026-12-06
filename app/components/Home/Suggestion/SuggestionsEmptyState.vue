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
  // The day's suggestions have all been handled, rather than none collected yet
  done: {
    type: Boolean,
    default: false
  }
})
</script>
