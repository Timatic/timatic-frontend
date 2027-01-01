<template>
  <budget-detail :budget-id="route.params.id" />
</template>

<script setup>
useHead({ title: 'Budget - Timatic' })

const route = useRoute()
</script>
