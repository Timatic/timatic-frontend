<template>
  <div>
    <div
      class="fixed top-0 right-0 cursor-pointer flex flex-col items-center mt-4 mr-4 text-white text-sm z-50"
      @click="$emit('closeModal', true)"
    >
      <CloseIcon />
      <span class="text-sm">(Esc)</span>
    </div>
    <div class="fixed w-full h-full bg-gray-900 opacity-25 top-0 right-0 z-40" @click="$emit('closeModal', true)" />
    <div class="z-50 top-0 left-0 w-full absolute shadow-lg">
      <suggestion-card
        :suggestion="suggestion"
        :is-inside-modal="true"
        @close-modal="$emit('closeModal', true)"
        @modal="$emit('modal', $event)"
      />
      <suggestion-block
        v-for="suggestionBlock in suggestionBlocks"
        :key="suggestionBlock.id"
        :suggestion-block="suggestionBlock"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted } from 'vue'
import SuggestionBlock from './SuggestionBlock.vue'
import CloseIcon from '~/assets/svg/close.svg'

const props = defineProps({
  suggestion: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['closeModal', 'modal'])

const suggestionBlocks = computed(() => props.suggestion.suggestionBlocks.sortBy('startedAt').all())

function closeOnEscape (e) {
  if (e.code === 'Escape') {
    emit('closeModal', true)
  }
}

onMounted(() => window.addEventListener('keyup', closeOnEscape))
onBeforeUnmount(() => window.removeEventListener('keyup', closeOnEscape))
</script>
