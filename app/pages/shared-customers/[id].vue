<template>
  <div class="font-body bg-background min-h-screen">
    <div v-if="loadError" class="page-margins page-width text-page-title text-xl pt-8 px-8">
      {{ $t(loadError) }}
    </div>
    <template v-else-if="budgets">
      <div v-if="budgets.length === 0" class="page-margins page-width text-page-title text-xl pt-8 px-8">
        {{ $t('sharedCustomer.noBudgets') }}
      </div>
      <budget-detail
        v-for="budget in budgets"
        :key="budget.id"
        :budget-id="budget.id"
        is-public
        :public-budget="budget"
        :public-customer="customer"
        :public-budget-type="budgetTypes.get(budget.budgetTypeId)"
        @load-failed="showLoadError"
      />
    </template>
  </div>
</template>

<script setup>
import collect from 'collect.js'
import { parseJsonApiDataToBudgets } from '~/stores/budgets'
import { getTimaticApi, setShareToken } from '~/utils/timaticApi'

definePageMeta({ public: true })
useHead({ title: 'Budgets - Timatic', meta: [{ name: 'robots', content: 'noindex' }] })

const budgets = ref(null)
const customer = ref({})
const budgetTypes = ref(new Map())
const loadError = ref(null)

// The token travels in the fragment, so it never reaches a server log.
const token = useRoute().hash.slice(1)
setShareToken(token)
onBeforeUnmount(() => setShareToken(null))

onMounted(() => {
  if (!token) {
    loadError.value = 'sharedCustomer.invalidLink'
    return
  }

  // The backend narrows the list to this customer's active budgets that are shown to the customer
  getTimaticApi().$get('budgets', { params: { include: 'customer,budgetType', page: { size: 1000 } } })
    .then((response) => {
      const included = collect(response.included).map(item => ({ id: item.id, type: item.type, ...item.attributes }))
      customer.value = included.firstWhere('type', 'customers') || {}
      budgetTypes.value = new Map(included.where('type', 'budgetTypes')
        .map(budgetType => [budgetType.id, { ...budgetType, hasRenewalFrequency: budgetType.renewalFrequencies.length > 0 }])
        .all())
      budgets.value = parseJsonApiDataToBudgets(response.data, response.included).all()
    })
    .catch(showLoadError)
})

function showLoadError (error) {
  loadError.value = error.response?.status === 401 ? 'sharedCustomer.invalidLink' : 'sharedCustomer.loadFailed'
}
</script>
