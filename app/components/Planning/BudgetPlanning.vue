<template>
  <div>
    <div class="overflow-x-auto rounded border border-filter bg-white shadow-standard">
      <table class="w-full table-fixed text-right" style="min-width: 1180px">
        <colgroup>
          <col width="226">
          <col width="92">
          <col v-for="month in 12" :key="month">
          <col width="148">
        </colgroup>
        <thead class="text-sm text-label">
          <tr>
            <th colspan="2" />
            <th v-for="group in monthGroups" :key="group.label" :colspan="group.months" class="separator pt-2 text-center text-xs font-normal" :class="{ 'bg-avatar': group.isCurrent }">
              {{ $t('planning.' + group.label) }}
            </th>
            <th class="separator" />
          </tr>
          <tr>
            <th class="py-3 pl-4 text-left font-normal">{{ $t('budget') }}</th>
            <th class="px-2 font-normal">{{ $t('planning.fromYear', { year: year - 1 }) }}</th>
            <th v-for="month in 12" :key="month" class="px-2 font-normal" :class="monthClass(month)">
              {{ moment({ month: month - 1 }).format('MMM') }}
            </th>
            <th class="separator px-2 font-normal">{{ $t('planning.balance') }}</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="budget in budgets" :key="budget.id">
            <tr class="border-t border-filter align-top" data-test="budget">
              <td class="py-3 pl-4 text-left">
                <component
                  :is="budget.isMonthly ? 'button' : 'div'"
                  :type="budget.isMonthly ? 'button' : null"
                  :aria-expanded="budget.isMonthly ? opened.has(budget.id) : null"
                  class="flex w-full gap-2 text-left"
                  @click="budget.isMonthly && toggle(budget.id)"
                >
                  <span class="w-3 flex-none text-xs leading-5 text-filter-text">{{ budget.isMonthly ? (opened.has(budget.id) ? '▼' : '▶') : '' }}</span>
                  <span class="mt-1 h-3 w-3 flex-none rounded-sm" :style="{ backgroundColor: budget.color }" />
                  <span class="min-w-0 text-sm leading-5">
                    <span class="block truncate font-medium text-table-title">{{ budget.customerName }}</span>
                    <span class="block truncate">{{ budget.title }}</span>
                    <span class="block text-label">{{ $t('planning.' + (budget.renewalFrequency ?? 'oneTime'), { hours: hours(budget.initialMinutes) }) }}</span>
                  </span>
                </component>
              </td>
              <td class="px-2 py-3 text-sm">
                <span v-if="budget.startBalanceMinutes" :class="balanceColor(budget.startBalanceMinutes)">{{ balanceLabel(budget.startBalanceMinutes) }}</span>
              </td>
              <td v-for="(month, index) in budget.months" :key="index" class="px-2 py-3" :class="monthClass(index + 1)">
                <template v-if="month">
                  <span class="block font-medium" :class="usedColor(month, index + 1)">{{ hours(month.usedMinutes) }}</span>
                  <small v-if="budget.isMonthly" class="block whitespace-nowrap text-xs" :class="balanceColor(month.remainingMinutes)">{{ balanceLabel(month.remainingMinutes) }}</small>
                </template>
                <span v-else class="text-filter-text">–</span>
              </td>
              <td class="separator px-2 py-3">
                <span class="inline-block whitespace-nowrap rounded-full px-3 py-0.5 text-sm font-medium" :class="balancePill(budget.balanceMinutes)">
                  {{ balanceMinutesLabel(budget.balanceMinutes) }}
                </span>
                <small class="mt-1 block text-xs text-label">{{ untilLabel(budget) }}</small>
              </td>
            </tr>
            <template v-if="opened.has(budget.id)">
              <tr v-for="line in detailLines(budget)" :key="budget.id + line.label" class="bg-background text-sm text-table-title" data-test="budget-detail">
                <td class="py-1.5 pl-12 text-left text-label">{{ $t('planning.' + line.label) }}</td>
                <td class="px-2">
                  <span v-if="line.label === 'runningBalance' && budget.startBalanceMinutes" :class="balanceColor(budget.startBalanceMinutes)">{{ balanceLabel(budget.startBalanceMinutes) }}</span>
                </td>
                <td v-for="(minutes, index) in line.months" :key="index" class="px-2" :class="monthClass(index + 1)">
                  <template v-if="minutes !== null">
                    <span v-if="line.isBalance" class="whitespace-nowrap" :class="balanceColor(minutes)">{{ balanceLabel(minutes) }}</span>
                    <template v-else>{{ hours(minutes) }}</template>
                  </template>
                </td>
                <td class="separator" />
              </tr>
            </template>
          </template>
        </tbody>
      </table>
      <div v-if="loadedYear === year && budgets.length === 0" class="border-t border-filter p-8 text-center text-label">
        {{ $t('planning.noBudgets', { year }) }}
      </div>
    </div>
    <p class="mt-4 text-sm text-label">{{ $t('planning.budgetsHint') }}</p>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import moment from 'moment'
import { useI18n } from 'vue-i18n'
import { hours } from '~/utils/planning'
import { usePlanningStore } from '~/stores/planning'
import { useBudgetsStore } from '~/stores/budgets'
import { useCustomersStore } from '~/stores/customers'

const props = defineProps({
  year: { type: Number, required: true }
})

const { t } = useI18n()
const planningStore = usePlanningStore()
const budgetsStore = useBudgetsStore()
const customersStore = useCustomersStore()

const opened = ref(new Set())
const loadedYear = ref(null)

const currentMonth = computed(() => {
  const today = moment()
  if (props.year === today.year()) return today.month() + 1
  return props.year < today.year() ? 13 : 0
})

const defaultBalanceMonth = computed(() => currentMonth.value >= 1 && currentMonth.value <= 12 ? currentMonth.value : 12)

const monthGroups = computed(() => [
  { label: 'booked', months: Math.min(currentMonth.value, 13) - 1 },
  { label: 'both', months: currentMonth.value >= 1 && currentMonth.value <= 12 ? 1 : 0, isCurrent: true },
  { label: 'planned', months: Math.min(12, 12 - currentMonth.value) }
].filter(group => group.months > 0))

const monthsByBudget = computed(() => {
  const byBudget = {}
  for (const month of planningStore.budgetPlanningMonths) {
    (byBudget[month.budgetId] ??= []).push(createMonth(month))
  }
  return byBudget
})

const budgets = computed(() => Object.entries(monthsByBudget.value)
  .map(([budgetId, months]) => ({ budget: budgetsStore.getById(budgetId), months }))
  .filter(({ budget }) => budget)
  .map(({ budget, months }) => {
    const customer = customersStore.getById(budget.customerId)
    const lastPlannedMonth = months.findLast(({ lastPlannedDate }) => lastPlannedDate)
    const balanceMonth = lastPlannedMonth ?? months.findLast(({ month }) => month <= defaultBalanceMonth.value) ?? months[0]
    return {
      id: budget.id,
      title: budget.title,
      renewalFrequency: budget.renewalFrequency,
      initialMinutes: budget.initialMinutes,
      isMonthly: budget.renewalFrequency === 'monthly',
      customerName: customer?.name ?? '',
      color: '#' + (customer?.color ?? '818c8e'),
      startBalanceMinutes: months[0].month === 1 ? months[0].startBalanceMinutes : 0,
      hasRunningBalance: months.some(({ startBalanceMinutes }) => startBalanceMinutes !== 0),
      balanceMinutes: balanceMonth.endBalanceMinutes,
      balanceDate: moment({ year: balanceMonth.year, month: balanceMonth.month - 1 }).endOf('month'),
      plannedUntil: lastPlannedMonth?.lastPlannedDate,
      months: Array.from({ length: 12 }, (_, index) => months.find(({ month }) => month === index + 1) ?? null)
    }
  })
  .sort((a, b) => a.customerName.localeCompare(b.customerName) || a.title.localeCompare(b.title)))

watch(() => props.year, async (year) => {
  await Promise.all([planningStore.fetchBudgetPlanningMonths(year), budgetsStore.fetch({ loadArchived: true })])
  loadedYear.value = year
}, { immediate: true })

function createMonth (month) {
  const usedMinutes = month.bookedMinutes + month.plannedMinutes
  const remainingMinutes = month.initialMinutes - usedMinutes
  return { ...month, usedMinutes, remainingMinutes, endBalanceMinutes: month.startBalanceMinutes + remainingMinutes }
}

function detailLines (budget) {
  const line = (label, value, isBalance = false) => ({
    label,
    isBalance,
    months: budget.months.map((month, index) => month ? value(month, index + 1) : null)
  })

  const lines = [
    line('budgetHours', month => month.initialMinutes),
    line('booked', (month, number) => number <= currentMonth.value || month.bookedMinutes ? month.bookedMinutes : null),
    line('planned', (month, number) => number >= currentMonth.value ? month.plannedMinutes : null),
    line('difference', month => month.remainingMinutes, true)
  ]

  if (budget.hasRunningBalance) {
    lines.push(line('runningBalance', month => month.endBalanceMinutes, true))
  }

  return lines
}

function toggle (id) {
  const next = new Set(opened.value)
  if (!next.delete(id)) {
    next.add(id)
  }
  opened.value = next
}

function untilLabel ({ plannedUntil, balanceDate }) {
  const date = moment(plannedUntil ?? balanceDate)
  return t(plannedUntil ? 'planning.plannedUntil' : 'planning.until', { date: date.format(date.year() === props.year ? 'D MMM' : 'D MMM YYYY') })
}

function monthClass (month) {
  return {
    'bg-avatar': month === currentMonth.value,
    separator: month === 1 || month === currentMonth.value || month === currentMonth.value + 1
  }
}

function usedColor (month, number) {
  if (month.usedMinutes === 0) return 'text-filter-text'
  return number > currentMonth.value ? 'planned' : 'text-table-title'
}

function balanceColor (minutes) {
  if (hours(minutes) === 0) return 'even'
  return minutes > 0 ? 'left' : 'over'
}

function balancePill (minutes) {
  return balanceColor(minutes) + '-pill ' + balanceColor(minutes)
}

function balanceLabel (minutes) {
  return t('planning.' + balanceColor(minutes) + 'Amount', { hours: Math.abs(hours(minutes)) })
}

function balanceMinutesLabel (minutes) {
  return t('planning.' + balanceColor(minutes) + 'Balance', { hours: Math.abs(hours(minutes)) })
}
</script>

<style scoped>
.separator {
  @apply border-l border-filter;
}

.planned {
  color: #3C7FB1;
}

.even {
  color: #35804A;
}

.left {
  color: #8A6408;
}

.over {
  color: #D00505;
}

.even-pill {
  background-color: #E3F4E7;
}

.left-pill {
  background-color: #FCF7E8;
  box-shadow: inset 0 0 0 1px #F4CA64;
}

.over-pill {
  background-color: #FDE8E8;
  box-shadow: inset 0 0 0 1px #E58A8A;
}
</style>
