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
              <td v-for="cell in budget.cells" :key="cell.number" :colspan="cell.span" class="px-2 py-3" :class="cell.period ? 'separator' : monthClass(cell.number)">
                <div v-if="cell.period" class="rounded bg-background p-1 text-center" data-test="booked-period">
                  <span class="block font-medium text-table-title">{{ hours(cell.period.spentMinutes) }}</span>
                  <small class="block text-xs text-label">{{ $t('planning.bookedSince', { date: moment(cell.period.startDate).format('D MMM YYYY') }) }}</small>
                  <small v-if="cell.plannedMinutes" class="planned block text-xs">{{ $t('planning.plannedThisMonth', { hours: hours(cell.plannedMinutes), month: moment({ month: currentMonth - 1 }).format('MMM') }) }}</small>
                </div>
                <template v-else-if="cell.month">
                  <span class="block font-medium" :class="usedColor(cell.month, cell.number)">{{ hours(cell.month.usedMinutes) }}</span>
                  <small v-if="budget.isMonthly" class="block whitespace-nowrap text-xs" :class="balanceColor(cell.month.remainingMinutes)">{{ balanceLabel(cell.month.remainingMinutes) }}</small>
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
      <div v-if="planningStore.budgetPlanning.year === year && budgets.length === 0" class="border-t border-filter p-8 text-center text-label">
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
import { useBudgetTypesStore } from '~/stores/budgetTypes'
import { useCustomersStore } from '~/stores/customers'

const props = defineProps({
  year: { type: Number, required: true }
})

const { t } = useI18n()
const planningStore = usePlanningStore()
const budgetsStore = useBudgetsStore()
const budgetTypesStore = useBudgetTypesStore()
const customersStore = useCustomersStore()

const opened = ref(new Set())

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

const budgets = computed(() => {
  const { year, months, periods } = planningStore.budgetPlanning
  if (year !== props.year) return []

  return Object.entries(periods)
    .map(([budgetId, budgetPeriods]) => ({ budget: budgetsStore.getById(budgetId), budgetPeriods }))
    .filter(({ budget }) => budget)
    .map(({ budget, budgetPeriods }) => createRow(budget, months.filter(({ budgetId }) => budgetId === budget.id), budgetPeriods))
    .sort((a, b) => a.customerName.localeCompare(b.customerName) || a.title.localeCompare(b.title))
})

watch(() => props.year, year => Promise.all([
  planningStore.fetchBudgetPlanning(year),
  budgetsStore.fetch({ loadArchived: true })
]), { immediate: true })

function createRow (budget, plannedMonths, budgetPeriods) {
  const isMonthly = budget.renewalFrequency === 'monthly'
  const budgetType = budgetTypesStore.collection.firstWhere('id', budget.budgetTypeId)
  const hasRunningBalance = Boolean(budget.renewalFrequency) && !budgetType?.unusedHoursExpire
  const january = monthIndex(props.year, 1)

  const periods = budgetPeriods.map((period) => {
    const startDate = moment(period.startDate)
    return { ...period, startIndex: monthIndex(startDate.year(), startDate.month() + 1) }
  })
  const lastDate = moment(budgetPeriods.at(-1).endDate).subtract(1, 'second')
  const isRunning = index => index >= periods[0].startIndex && index <= monthIndex(lastDate.year(), lastDate.month() + 1)
  const periodAt = index => periods.findLast(({ startIndex }) => startIndex <= index) ?? periods[0]
  const plannedUntil = (until, from = 0) => plannedMonths
    .map(({ year, month, plannedMinutes }) => ({ index: monthIndex(year, month), plannedMinutes }))
    .filter(({ index }) => index >= from && index <= until)
    .reduce((total, { plannedMinutes }) => total + plannedMinutes, 0)
  const balanceAt = (index) => {
    const period = periodAt(index)
    return period.balanceMinutes - plannedUntil(index, hasRunningBalance || period === periods[0] ? 0 : period.startIndex)
  }

  const months = Array.from({ length: 12 }, (_, offset) => {
    const index = january + offset
    const planned = plannedMonths.find(({ year, month }) => monthIndex(year, month) === index)
    if (!planned && !isRunning(index)) return null

    const plannedMinutes = planned?.plannedMinutes ?? 0
    const period = isMonthly ? periods.find(({ startIndex }) => startIndex === index) : null
    const initialMinutes = period?.initialMinutes ?? 0
    const bookedMinutes = period?.spentMinutes ?? 0
    const usedMinutes = bookedMinutes + plannedMinutes
    return { year: props.year, month: offset + 1, plannedMinutes, initialMinutes, bookedMinutes, usedMinutes, remainingMinutes: initialMinutes - usedMinutes, endBalanceMinutes: balanceAt(index) }
  })

  const existingMonths = months.filter(Boolean)
  const lastPlannedMonth = existingMonths.findLast(({ plannedMinutes }) => plannedMinutes > 0)
  const balanceMonth = lastPlannedMonth ?? existingMonths.findLast(({ month }) => month <= defaultBalanceMonth.value) ?? existingMonths[0]
  const firstPeriod = periodAt(january)
  const customer = customersStore.getById(budget.customerId)

  return {
    id: budget.id,
    title: budget.title,
    renewalFrequency: budget.renewalFrequency,
    initialMinutes: budget.initialMinutes,
    isMonthly,
    hasRunningBalance,
    customerName: customer?.name ?? '',
    color: '#' + (customer?.color ?? '818c8e'),
    startBalanceMinutes: hasRunningBalance && firstPeriod.startIndex === january
      ? firstPeriod.balanceMinutes - firstPeriod.remainingMinutes - plannedUntil(january - 1)
      : 0,
    balanceMinutes: balanceMonth.endBalanceMinutes,
    balanceDate: moment({ year: balanceMonth.year, month: balanceMonth.month - 1 }).endOf('month'),
    isPlanned: Boolean(lastPlannedMonth),
    months,
    cells: isMonthly ? months.map((month, offset) => ({ number: offset + 1, span: 1, month })) : createPeriodCells(months, periodAt)
  }
}

function createPeriodCells (months, periodAt) {
  const cells = []
  months.forEach((month, offset) => {
    const number = offset + 1
    if (!month || number > currentMonth.value) {
      cells.push({ number, span: 1, month })
      return
    }

    const period = periodAt(monthIndex(props.year, number))
    if (cells.at(-1)?.period !== period) {
      cells.push({ number, span: 0, period, plannedMinutes: 0 })
    }
    cells.at(-1).span++
    cells.at(-1).plannedMinutes += month.plannedMinutes
  })
  return cells
}

function monthIndex (year, month) {
  return year * 12 + month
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

function untilLabel ({ isPlanned, balanceDate }) {
  return isPlanned
    ? t('planning.plannedUntil', { month: balanceDate.format('MMM') })
    : t('planning.until', { date: balanceDate.format('D MMM') })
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
