<template>
  <AdminPage>
    <div class="flex justify-between items-center pb-4">
      <div class="text-2xl leading-8 font-bold">
        <span data-tip="page-title">{{ $t('admin.budgetTypes.title') }}</span>
      </div>
      <button
        v-if="usersStore.can('budget-types.create')"
        class="bg-action-button py-2 px-10 rounded text-white font-normal h-12"
        @click="selectedBudgetType = {}"
      >
        {{ $t('admin.budgetTypes.create') }}
      </button>
    </div>
    <vue-good-table
      :columns="columns"
      :rows="rows"
      :sort-options="{ enabled: true, initialSortBy: { field: 'title', type: 'asc' } }"
      @row-click="({ row }) => selectedBudgetType = budgetTypesStore.collection.firstWhere('id', row.id)"
    />

    <EditBudgetTypeModal
      v-if="selectedBudgetType"
      :budget-type="selectedBudgetType"
      @close-modal="selectedBudgetType = null"
      @saved="onSaved"
    />
  </AdminPage>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from 'vue-toast-notification'
import EditBudgetTypeModal from '~/components/Admin/EditBudgetTypeModal.vue'
import { useBudgetTypesStore } from '~/stores/budgetTypes'
import { useUsersStore } from '~/stores/users'

useHead({ title: 'Budget types - Timatic' })

const { t } = useI18n()
const toast = useToast()
const budgetTypesStore = useBudgetTypesStore()
const usersStore = useUsersStore()

const selectedBudgetType = ref(null)

const columns = [
  { label: t('admin.budgetTypes.name'), field: 'title' },
  { label: t('renewalFrequency'), field: 'frequencies' },
  { label: t('admin.budgetTypes.unusedHours'), field: 'unusedHours' },
  { label: t('status'), field: 'status' }
]

const rows = computed(() => budgetTypesStore.collection.map(budgetType => ({
  id: budgetType.id,
  title: budgetType.title,
  frequencies: budgetType.renewalFrequencies.map(frequency => t(frequency)).join(', ') || t('once'),
  unusedHours: budgetType.hasRenewalFrequency
    ? t(budgetType.unusedHoursExpire ? 'admin.budgetTypes.expire' : 'admin.budgetTypes.keepBalance')
    : '',
  status: t(budgetType.isArchived ? 'archived' : 'active')
})).all())

async function onSaved () {
  selectedBudgetType.value = null
  toast.success(t('admin.budgetTypes.saved'))
  await budgetTypesStore.fetch({ force: true })
}
</script>
