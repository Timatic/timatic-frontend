<template>
  <div class="flex flex-col items-center justify-center text-center font-bold text-bar-icon pointer-events-none">
    <component :is="icon" class="mb-6" />
    <slot />
  </div>
</template>

<script setup>
defineProps({
  icon: {
    type: [Object, Function],
    required: true
  }
})
</script>
