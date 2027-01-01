<template>
  <p v-if="repositories.length" class="text-filter-text text-sm leading-5">
    <template v-for="(repository, index) in repositories.slice(0, 2)" :key="repository.name">
      <template v-if="index > 0">, </template>
      <a v-if="repository.url" :href="repository.url" target="_blank" class="underline hover:text-action-button">{{ repository.name }}</a>
      <template v-else>{{ repository.name }}</template>
    </template>
    {{ repositories.length > 2 ? $t('moreCount', { count: repositories.length - 2 }) : '' }}
  </p>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  events: {
    required: true,
    type: Array
  }
})

const repositories = computed(() => {
  const urls = new Map()

  for (const { metaData } of props.events) {
    if (metaData?.repository) {
      urls.set(metaData.repository, urls.get(metaData.repository) ?? httpUrlOrNull(metaData.repositoryUrl))
    }
  }

  return [...urls].map(([name, url]) => ({ name, url }))
})

function httpUrlOrNull (url) {
  return /^https?:\/\//i.test(url) ? url : null
}
</script>
