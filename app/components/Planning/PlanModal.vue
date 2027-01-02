<template>
  <base-modal
    :title="$t(plan.id ? 'planning.edit' : 'planning.add')"
    width="w-1/2"
    :api-error="error"
    @close-modal="$emit('closeModal')"
    @submit-modal="submit"
  >
    <template #content>
      <div class="grid w-full grid-cols-3 gap-x-4 gap-y-4">
        <div class="col-span-3">
          <label for="userSelect" class="text-sm leading-5">{{ $t('planning.employee') }} *</label>
          <VeeField v-slot="{ errors }" name="user" rules="required" :model-value="user">
            <user-select v-model="user" :classes="{ invalid: errors.length > 0 }" />
          </VeeField>
        </div>
        <div class="col-span-3">
          <label class="text-sm leading-5">{{ $t('customer') }} *</label>
          <VeeField v-slot="{ errors }" name="customer" rules="required" :model-value="customer">
            <customer-select v-model="customer" :classes="{ invalid: errors.length > 0 }" />
          </VeeField>
        </div>
        <div class="col-span-3">
          <label for="planBudget" class="text-sm leading-5">{{ $t('budget') }} *</label>
          <VeeField v-slot="{ errors }" name="budget" rules="required" :model-value="budget">
            <vue-select
              v-model="budget"
              input-id="planBudget"
              :options="budgetOptions"
              label="title"
              :clearable="false"
              :select-on-tab="true"
              :disabled="!customer"
              :placeholder="$t('selectBudget')"
              :class="{ invalid: errors.length > 0 }"
            >
              <template #no-options>{{ $t('planning.noBudgetForEmployee') }}</template>
            </vue-select>
          </VeeField>
        </div>
        <div>
          <label for="startsOn" class="text-sm leading-5">{{ $t('planning.from') }} *</label>
          <VeeField v-slot="{ errors }" name="startsOn" rules="required" :model-value="startsOn">
            <date-picker
              v-model:value="startsOn"
              type="date"
              style="width: 100%"
              value-type="YYYY-MM-DD"
              format="DD-MM-YYYY"
              :clearable="false"
              :input-attr="{ id: 'startsOn' }"
              :class="{ invalid: errors.length > 0 }"
            />
          </VeeField>
        </div>
        <div>
          <label for="endsOn" class="text-sm leading-5">{{ $t('planning.untilAndIncluding') }} *</label>
          <VeeField v-slot="{ errors }" name="endsOn" rules="required" :model-value="endsOn">
            <date-picker
              v-model:value="endsOn"
              type="date"
              style="width: 100%"
              value-type="YYYY-MM-DD"
              format="DD-MM-YYYY"
              :clearable="false"
              :input-attr="{ id: 'endsOn' }"
              :disabled-date="isBeforeStart"
              :class="{ invalid: errors.length > 0 }"
            />
          </VeeField>
        </div>
        <div>
          <label for="hoursPerDay" class="text-sm leading-5">{{ $t('planning.hoursPerDay') }} *</label>
          <VeeField v-slot="{ errors }" name="hoursPerDay" rules="required" :model-value="hoursPerDay">
            <input id="hoursPerDay" v-model.number="hoursPerDay" type="number" min="0.25" max="24" step="0.25" class="field text-right" :class="{ invalid: errors.length > 0 }">
          </VeeField>
        </div>
        <div class="col-span-3">
          <label for="planDescription" class="text-sm leading-5">{{ $t('description') }}</label>
          <input id="planDescription" v-model.trim="description" type="text" maxlength="255" class="field">
        </div>
        <div v-if="summary" class="col-span-3 rounded px-4 py-3" :class="summary.days ? 'bg-avatar text-page-title' : 'bg-info-background text-info-text'" data-test="summary">
          {{ summary.text }}
        </div>
      </div>
    </template>
    <template v-if="plan.id" #footer-left>
      <button type="button" class="text-warning-button" @click="remove">{{ $t('planning.delete') }}</button>
    </template>
    <template #submit-button>
      <button class="h-12 rounded bg-action-button px-10 py-2 font-normal text-white disabled:opacity-50" type="submit" :disabled="isSaving || summary?.days === 0">
        {{ $t('planning.save') }}
      </button>
    </template>
  </base-modal>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import moment from 'moment'
import VueSelect from 'vue-select'
import DatePicker from 'vue-datepicker-next'
import { useI18n } from 'vue-i18n'
import { usePlanningStore } from '~/stores/planning'
import { useBudgetsStore } from '~/stores/budgets'
import { useCustomersStore } from '~/stores/customers'
import { useUsersStore } from '~/stores/users'
import { DATE_FORMAT, addDays, hours, plannedDays } from '~/utils/planning'

const props = defineProps({
  plan: { type: Object, required: true }
})

const emit = defineEmits(['closeModal', 'saved'])

const { t } = useI18n()
const planningStore = usePlanningStore()
const budgetsStore = useBudgetsStore()
const customersStore = useCustomersStore()
const usersStore = useUsersStore()

const noBudget = { id: null, title: t('planning.noBudget') }

const user = ref(usersStore.collection.firstWhere('id', props.plan.userId) ?? null)
const customer = ref(customersStore.getById(props.plan.customerId) ?? null)
const budget = ref(props.plan.budgetId !== undefined ? budgetsStore.getById(props.plan.budgetId) ?? noBudget : null)
const startsOn = ref(props.plan.startsOn ?? moment().format(DATE_FORMAT))
const endsOn = ref(props.plan.endsOn ?? moment().format(DATE_FORMAT))
const hoursPerDay = ref(props.plan.minutesPerDay ? props.plan.minutesPerDay / 60 : 8)
const description = ref(props.plan.description ?? '')
const error = ref(null)
const isSaving = ref(false)

const budgetOptions = computed(() => {
  if (!customer.value) return []

  const budgets = budgetsStore.getActiveBudgetsFromCustomer(customer.value.id).all()
    .filter(item => !item.expired && (!user.value || item.allowedUsers.length === 0 || item.allowedUsers.some(({ id }) => id === user.value.id)))
    .sort((a, b) => a.title.localeCompare(b.title))

  return customer.value.isOwnOrganization ? [noBudget, ...budgets] : budgets
})

const draft = computed(() => ({
  id: props.plan.id,
  userId: user.value?.id,
  customerId: customer.value?.id,
  budgetId: budget.value?.id ?? null,
  startsOn: startsOn.value,
  endsOn: endsOn.value,
  minutesPerDay: Math.round(hoursPerDay.value * 60),
  description: description.value || null
}))

const summary = computed(() => {
  const plan = draft.value
  if (!plan.userId || !plan.startsOn || !plan.endsOn || plan.endsOn < plan.startsOn || !(plan.minutesPerDay > 0)) return null

  const days = plannedDays(plan, planningStore.employmentMinutesOn)
  const name = user.value.givenName
  if (days.length === 0) {
    return { days: 0, text: t('planning.summaryNone', { name }) }
  }

  const total = hours(days.reduce((sum, { minutes }) => sum + minutes, 0))
  const text = t('planning.summary', { days: days.length, hours: total }, days.length)
  const workedDates = new Set(days.map(({ date }) => date))
  const daysOff = [1, 2, 3, 4, 5]
    .map(weekday => firstDateOn(weekday))
    .filter(date => date <= plan.endsOn && !workedDates.has(date))
    .map(date => moment(date).format('dddd'))

  return {
    days: days.length,
    text: daysOff.length ? text + ' ' + t('planning.summaryDaysOff', { name, weekdays: daysOff.join(', ') }) : text
  }
})

watch(() => customer.value?.id, () => {
  budget.value = budgetOptions.value.length === 1 ? budgetOptions.value[0] : null
})

watch(() => user.value?.id, () => {
  if (budget.value?.id && !budgetOptions.value.some(({ id }) => id === budget.value.id)) {
    budget.value = null
  }
})

watch(startsOn, () => {
  if (endsOn.value < startsOn.value) {
    endsOn.value = startsOn.value
  }
})

onMounted(() => {
  if (planningStore.employmentHours.length === 0) {
    planningStore.fetchEmploymentHours()
  }
})

function firstDateOn (weekday) {
  return addDays(startsOn.value, (weekday - moment(startsOn.value).isoWeekday() + 7) % 7)
}

function isBeforeStart (date) {
  return moment(date).isBefore(startsOn.value, 'day')
}

async function submit () {
  await run(() => planningStore.savePlan(draft.value))
}

async function remove () {
  if (!window.confirm(t('planning.confirmDelete'))) {
    return
  }
  await run(() => planningStore.deletePlan(props.plan.id))
}

async function run (action) {
  isSaving.value = true
  try {
    await action()
    emit('saved')
  } catch (e) {
    error.value = e
  } finally {
    isSaving.value = false
  }
}
</script>

<style scoped>
.field {
  @apply h-8 w-full rounded border border-input-border px-2;
}
</style>
