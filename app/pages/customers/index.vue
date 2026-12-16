<template>
  <div class="font-body">
    <app-bar />

    <div class="bg-background">
      <div class="page-margins page-width min-h-screen">
        <div class="text-page-title">
          <div class="p-8">
            <div class="flex justify-between items-center pb-4">
              <div class="text-2xl leading-8 text-page-title font-bold w-1/3">
                <span data-tip="page-title">{{ $t('customers') }}</span>
              </div>
              <button
                v-if="usersStore.can('customers.create')"
                class="bg-action-button py-2 px-10 rounded text-white font-normal h-12"
                data-tip="create-customer"
                @click="showCreateModal = true"
              >
                {{ $t('customerForm.create') }}
              </button>
            </div>
            <vue-good-table
              :columns="columns"
              :rows="customersStore.collection.sortBy('name').all()"
              @row-click="selectCustomer"
            >
              <template #table-column="props">
                <div class="text-sm leading-5 text-label font-normal">
                  {{ props.column.label }}
                </div>
              </template>
              <template #table-row="props">
                <span v-if="props.column.field === 'name'" class="inline-flex items-center">
                  <span class="inline-block w-3 h-3 rounded-full mr-2" :style="{ backgroundColor: '#' + props.row.color }" />
                  {{ props.row.name }}
                </span>
                <span v-else>{{ props.formattedRow[props.column.field] }}</span>
              </template>
            </vue-good-table>
            <CustomerModal
              v-if="showCreateModal"
              @close-modal="showCreateModal = false"
              @saved="onCreated"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from '#app'
import { useCustomersStore } from '~/stores/customers'
import { useUsersStore } from '~/stores/users'

useHead({ title: 'Customers - Timatic' })

const { t } = useI18n()
const router = useRouter()
const customersStore = useCustomersStore()
const usersStore = useUsersStore()
const showCreateModal = ref(false)

const columns = [
  {
    label: t('name'),
    field: 'name',
    filterOptions: { enabled: true }
  }
]

watch(() => customersStore.collection, () => {
  const externalId = router.currentRoute.value.query.externalId
  if (externalId) {
    const customer = customersStore.getByExternalId(externalId)
    router.push({ path: '/customers/' + customer.id + '/' })
  }
})

function onCreated (customer) {
  showCreateModal.value = false
  router.push({ path: '/customers/' + customer.id + '/' })
}

function selectCustomer (row) {
  router.push({ path: '/customers/' + row.row.id + '/' })
}
</script>
