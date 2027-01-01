<template>
  <div class="font-body">
    <app-bar />

    <div class="bg-background">
      <div v-if="settingsStore.settings.hasCapacityPlanning" class="p-8 text-page-title page-margins page-width min-h-screen">
        <div class="flex items-center gap-4 mb-6">
          <h1 class="w-56 text-2xl font-bold leading-8">{{ $t('planning.title') }}</h1>

          <div class="flex gap-2 unselectable">
            <button type="button" class="period-button flex w-12 items-center" :aria-label="$t('planning.previous')" @click="step(-1)">
              <ArrowLeft class="m-auto" />
            </button>
            <div class="period-button flex items-center justify-center" :class="view === 'employees' ? 'w-52' : 'w-28'" data-test="period">
              {{ periodLabel }}
            </div>
            <button type="button" class="period-button flex w-12 items-center" :aria-label="$t('planning.next')" @click="step(1)">
              <ArrowRight class="m-auto" />
            </button>
          </div>
          <button type="button" class="period-button px-5" @click="goToToday">{{ $t('planning.today') }}</button>

          <div class="ml-auto flex h-12 overflow-hidden rounded border border-input-border bg-white" role="tablist">
            <button
              v-for="option in ['employees', 'budgets']"
              :key="option"
              type="button"
              role="tab"
              :aria-selected="view === option"
              class="px-6"
              :class="view === option ? 'bg-filter font-medium text-table-title' : ''"
              @click="view = option"
            >
              {{ $t('planning.' + option) }}
            </button>
          </div>
          <button v-if="canEdit" type="button" class="h-12 rounded bg-action-button px-8 font-medium text-white" @click="editedPlan = {}">
            {{ $t('planning.add') }}
          </button>
        </div>

        <EmployeePlanning v-if="view === 'employees'" :start="start" :can-edit="canEdit" @edit="editedPlan = $event" />
        <BudgetPlanning v-else :year="year" />

        <PlanModal v-if="editedPlan" :plan="editedPlan" @close-modal="editedPlan = null" @saved="onSaved" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import moment from 'moment'
import { useI18n } from 'vue-i18n'
import { navigateTo } from '#app'
import ArrowLeft from '~/assets/svg/arrow-left.svg'
import ArrowRight from '~/assets/svg/arrow-right.svg'
import { usePlanningStore } from '~/stores/planning'
import { useSettingsStore } from '~/stores/settings'
import { useUsersStore } from '~/stores/users'
import { DATE_FORMAT, addDays } from '~/utils/planning'

const { t } = useI18n()
useHead({ title: () => t('planning.title') + ' - Timatic' })

const planningStore = usePlanningStore()
const settingsStore = useSettingsStore()
const usersStore = useUsersStore()

const view = ref('employees')
const start = ref(moment().startOf('isoWeek').format(DATE_FORMAT))
const year = ref(moment().year())
const editedPlan = ref(null)

const canEdit = computed(() => usersStore.can('plans.update'))
const periodLabel = computed(() => view.value === 'employees'
  ? moment(start.value).format('D MMM') + ' – ' + moment(start.value).add(27, 'days').format('D MMM')
  : year.value)

watch(() => settingsStore.settings.hasCapacityPlanning, (isEnabled) => {
  if (isEnabled === false) {
    navigateTo('/')
  }
}, { immediate: true })

function step (direction) {
  if (view.value === 'employees') {
    start.value = addDays(start.value, direction * 7)
  } else {
    year.value += direction
  }
}

function goToToday () {
  start.value = moment().startOf('isoWeek').format(DATE_FORMAT)
  year.value = moment().year()
}

function onSaved () {
  editedPlan.value = null
  if (view.value === 'budgets') {
    planningStore.fetchBudgetPlannings(year.value)
  }
}
</script>

<style scoped>
.period-button {
  @apply h-12 rounded border border-input-border bg-white;
}
</style>
