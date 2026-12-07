<template>
  <div class="flex flex-col items-center justify-center text-center font-bold text-bar-icon pointer-events-none">
    <component :is="icon" class="mb-6" />
    <!-- pre-line turns a \n in the translation into a line break -->
    <p class="whitespace-pre-line">
      {{ text }}
    </p>
  </div>
</template>

<script setup>
defineProps({
  icon: {
    type: [Object, Function],
    required: true
  },
  text: {
    type: String,
    required: true
  }
})
</script>
