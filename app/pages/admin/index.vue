<template>
  <AdminPage />
</template>

<script setup>
import { watch } from 'vue'
import { useAdminMenu } from '~/utils/adminMenu'

const adminMenu = useAdminMenu()

watch(adminMenu, ([firstSection]) => {
  if (firstSection) {
    navigateTo(firstSection.path, { replace: true })
  }
}, { immediate: true })
</script>
