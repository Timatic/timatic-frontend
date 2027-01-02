<template>
  <div>
    <div class="rounded border border-filter bg-white shadow-standard unselectable">
      <div class="planning-row">
        <div />
        <div class="days" :style="{ gridTemplateColumns }">
          <div v-for="week in 4" :key="week" class="col-span-7 whitespace-nowrap border-l border-input-border pl-2 pt-2 text-sm font-medium text-label">
            {{ $t('planning.week', { number: moment(days[(week - 1) * 7]).isoWeek() }) }}
          </div>
          <div v-for="(date, index) in days" :key="date" class="pb-2 pt-1 text-center text-xs text-filter-text">
            <template v-if="!isNarrow(index)">
              {{ moment(date).format('dd') }}
              <span class="mx-auto block w-7 text-sm font-medium" :class="date === today ? 'rounded-full bg-action-button text-white' : 'text-page-title'">
                {{ moment(date).date() }}
              </span>
            </template>
          </div>
        </div>
      </div>

      <template v-for="employee in employees" :key="employee.id">
        <div class="planning-row border-t border-filter" data-test="employee">
          <button
            type="button"
            class="flex h-16 items-center gap-2 px-3 text-left"
            :aria-expanded="opened.has(employee.id)"
            @click="toggle(employee.id)"
          >
            <span class="w-3 text-xs text-filter-text">{{ opened.has(employee.id) ? '▼' : '▶' }}</span>
            <span class="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-avatar text-sm text-label">{{ initials(employee.fullName) }}</span>
            <span class="min-w-0">
              <span class="block truncate font-medium text-table-title">{{ employee.fullName }}</span>
              <span class="block text-sm text-label">{{ $t('planning.hoursPerWeek', { hours: employee.hoursPerWeek }) }}</span>
            </span>
          </button>
          <div class="days" :style="{ gridTemplateColumns }">
            <button
              v-for="day in employee.days"
              :key="day.date"
              type="button"
              :data-date="day.date"
              :disabled="!canEdit || day.status === 'off'"
              :title="addLabel(day)"
              class="addable day-status"
              :class="[day.status, { 'opacity-50': day.date < today }]"
              @click="addPlan(employee, day)"
            >
              <template v-if="day.status === 'free' || day.status === 'over'">
                {{ hours(Math.abs(day.freeMinutes)) }}h
                <small>{{ $t('planning.' + day.status) }}</small>
              </template>
              <template v-else-if="day.status === 'full'">✓</template>
            </button>
          </div>
        </div>

        <template v-if="opened.has(employee.id)">
          <div v-if="employee.lanes.length === 0" class="border-t border-filter py-3 pl-10 text-sm text-label">
            {{ $t('planning.noPlans') }}
          </div>
          <div v-for="lane in employee.lanes" :key="lane.key" class="planning-row border-t border-filter bg-background" data-test="lane">
            <div class="flex h-11 min-w-0 items-center gap-2 pl-10 pr-3">
              <template v-if="lane.isFirst">
                <span class="h-2.5 w-2.5 flex-none rounded-sm" :style="{ backgroundColor: lane.color }" />
                <span class="min-w-0 text-sm leading-4">
                  <span class="block truncate font-medium text-table-title">{{ lane.customerName }}</span>
                  <span class="block truncate text-label">{{ lane.budgetTitle }}</span>
                </span>
              </template>
            </div>
            <div class="days lane-days" :style="{ gridTemplateColumns }">
              <button
                v-for="(day, index) in employee.days"
                :key="day.date"
                type="button"
                class="addable"
                :disabled="!canEdit || day.status === 'off'"
                :title="addLabel(day)"
                :class="{ 'bg-filter': day.status === 'off' }"
                :style="{ gridColumn: index + 1 }"
                :data-date="day.date"
                @click="addPlan(employee, day, lane)"
              />
              <template v-for="block in lane.blocks" :key="block.key">
                <div
                  v-if="block.line"
                  class="pointer-events-none mx-0.5 h-0.5 self-center"
                  :style="{ gridColumn: block.gridColumn, backgroundColor: lane.color }"
                />
                <button
                  v-else
                  type="button"
                  class="plan-block"
                  :class="{ 'is-copy': block.isCopy, 'cursor-grab': canEdit, 'cursor-default': !canEdit }"
                  :style="{ gridColumn: block.gridColumn, '--plan-color': lane.color }"
                  :aria-label="block.label"
                  :title="block.plan.description"
                  data-test="plan"
                  @pointerdown="startDrag($event, block.plan, 'move')"
                  @click="openPlan(block.plan)"
                >
                  {{ hours(block.minutes) }}h <span class="font-normal">{{ block.plan.description }}</span>
                  <span
                    v-if="canEdit && block.isLast"
                    class="resize-handle"
                    data-test="resize"
                    @pointerdown.stop="startDrag($event, block.plan, 'resize')"
                  />
                </button>
              </template>
            </div>
          </div>
        </template>
      </template>

      <div v-if="isLoaded && employees.length === 0" class="border-t border-filter p-8 text-center text-label">
        {{ $t('planning.noEmployees') }}
      </div>
    </div>

    <div class="mt-4 flex items-center gap-6 text-sm text-label">
      <span v-for="status in ['full', 'free', 'over', 'off']" :key="status" class="flex items-center gap-2">
        <i class="legend" :class="status" />{{ $t('planning.legend.' + status) }}
      </span>
      <span v-if="canEdit" class="ml-auto">{{ $t('planning.dragHint') }}</span>
    </div>
    <p v-if="isLoaded && employees.length > 0 && usersWithoutEmploymentHours.length > 0" class="mt-2 text-sm text-label">
      {{ $t('planning.withoutEmploymentHours', { names: usersWithoutEmploymentHours.join(', ') }) }}
    </p>

    <div v-if="drag?.hasMoved" class="drag-tooltip" :style="{ left: drag.x + 14 + 'px', top: drag.y + 18 + 'px' }">
      {{ $t(drag.isCopy ? 'planning.copyTo' : 'planning.moveTo', { period: formatRange(drag.preview) }) }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import moment from 'moment'
import { useI18n } from 'vue-i18n'
import { useToast } from 'vue-toast-notification'
import { initials } from '~/utils/filters'
import { DATE_FORMAT, addDays, daysBetween, hours, movePlan, plannedDays, resizePlan } from '~/utils/planning'
import { usePlanningStore } from '~/stores/planning'
import { useBudgetsStore } from '~/stores/budgets'
import { useCustomersStore } from '~/stores/customers'
import { useUsersStore } from '~/stores/users'

const props = defineProps({
  start: { type: String, required: true },
  canEdit: { type: Boolean, default: false }
})

const emit = defineEmits(['edit'])

const { t } = useI18n()
const toast = useToast()
const planningStore = usePlanningStore()
const budgetsStore = useBudgetsStore()
const customersStore = useCustomersStore()
const usersStore = useUsersStore()

const today = moment().format(DATE_FORMAT)

const opened = ref(new Set())
const isLoaded = ref(false)
const drag = ref(null)
let hasJustDragged = false

const days = computed(() => Array.from({ length: 28 }, (_, index) => addDays(props.start, index)))

const visiblePlans = computed(() => {
  if (!drag.value?.hasMoved) return planningStore.plans
  const { plan, preview, isCopy } = drag.value
  return isCopy
    ? [...planningStore.plans, { ...preview, id: 'copy' }]
    : planningStore.plans.map(item => item.id === plan.id ? preview : item)
})

const employees = computed(() => usersStore.collection.all()
  .map(user => createEmployee(user))
  .filter(employee => employee.lanes.length > 0 || employee.days.some(day => day.status !== 'off'))
  .sort((a, b) => a.fullName.localeCompare(b.fullName)))

const usersWithoutEmploymentHours = computed(() => {
  const usersWithHours = new Set(planningStore.employmentHours.map(week => week.userId))
  return usersStore.collection.all().filter(user => !usersWithHours.has(user.id)).map(user => user.fullName).sort()
})

const gridTemplateColumns = computed(() => days.value
  .map((_, index) => isNarrow(index) ? '14px' : 'minmax(0, 1fr)')
  .join(' '))

const weekdaysWorked = computed(() => new Set(employees.value.flatMap(employee =>
  employee.days.flatMap((day, index) => day.status === 'off' ? [] : [index % 7])
)))

watch(() => props.start, fetchPlans)

onMounted(async () => {
  await Promise.all([planningStore.fetchEmploymentHours(), fetchPlans()])
  isLoaded.value = true
})

onBeforeUnmount(stopListening)

function fetchPlans () {
  return planningStore.fetchPlans(days.value[0], days.value[27])
}

function isNarrow (index) {
  return index % 7 > 4 && !weekdaysWorked.value.has(index % 7)
}

function createEmployee (user) {
  const plans = visiblePlans.value
    .filter(plan => plan.userId === user.id && plan.startsOn <= days.value[27] && plan.endsOn >= days.value[0])
    .map(plan => ({ ...plan, days: plannedDays(plan, planningStore.employmentMinutesOn) }))

  const plannedMinutes = {}
  for (const { date, minutes } of plans.flatMap(plan => plan.days)) {
    plannedMinutes[date] = (plannedMinutes[date] ?? 0) + minutes
  }

  const employeeDays = days.value.map((date) => {
    const employmentMinutes = planningStore.employmentMinutesOn(user.id, date)
    const freeMinutes = employmentMinutes - (plannedMinutes[date] ?? 0)
    const status = employmentMinutes === 0 ? 'off' : freeMinutes > 0 ? 'free' : freeMinutes < 0 ? 'over' : 'full'
    return { date, freeMinutes, status }
  })

  const weekStart = today >= days.value[0] && today <= days.value[27] ? moment(today).startOf('isoWeek').format(DATE_FORMAT) : days.value[0]

  return {
    id: user.id,
    fullName: user.fullName,
    hoursPerWeek: hours([0, 1, 2, 3, 4, 5, 6].reduce((total, day) => total + planningStore.employmentMinutesOn(user.id, addDays(weekStart, day)), 0)),
    days: employeeDays,
    lanes: createLanes(plans)
  }
}

function createLanes (plans) {
  const groups = {}
  for (const plan of plans) {
    (groups[plan.customerId + '-' + (plan.budgetId ?? plan.description)] ??= []).push(plan)
  }

  return Object.entries(groups)
    .map(([key, groupedPlans]) => {
      const { customerId, budgetId, description } = groupedPlans[0]
      const customer = customersStore.getById(customerId)
      return {
        key,
        customerId,
        budgetId,
        description: budgetId ? null : description,
        plans: groupedPlans,
        color: '#' + (customer?.color ?? '818c8e'),
        customerName: customer?.name ?? '',
        budgetTitle: budgetId ? budgetsStore.getById(budgetId)?.title ?? '' : description ?? t('planning.noBudget')
      }
    })
    .sort((a, b) => (a.customerName + a.budgetTitle).localeCompare(b.customerName + b.budgetTitle))
    .flatMap(({ plans: groupedPlans, key, ...group }) => stackOverlaps(groupedPlans).map((lanePlans, index) => ({
      ...group,
      key: key + '-' + index,
      isFirst: index === 0,
      blocks: lanePlans.flatMap(createBlocks)
    })))
}

function stackOverlaps (plans) {
  const lanes = []
  for (const plan of [...plans].sort((a, b) => a.startsOn.localeCompare(b.startsOn))) {
    const lane = lanes.find(lanePlans => lanePlans.at(-1).endsOn < plan.startsOn)
    if (lane) {
      lane.push(plan)
    } else {
      lanes.push([plan])
    }
  }
  return lanes
}

function createBlocks (plan) {
  const column = date => daysBetween(days.value[0], date) + 1
  const visibleDays = plan.days.filter(({ date }) => date >= days.value[0] && date <= days.value[27])
  if (visibleDays.length === 0) return []

  const blocks = []
  for (const { date, minutes } of visibleDays) {
    const previous = blocks.at(-1)
    if (previous && previous.until === column(date) && previous.minutes === minutes) {
      previous.until++
    } else {
      blocks.push({ from: column(date), until: column(date) + 1, minutes })
    }
  }

  const endsInView = plan.days.at(-1).date <= days.value[27]
  return [
    { key: plan.id + '-line', line: true, gridColumn: `${blocks[0].from} / ${blocks.at(-1).until}` },
    ...blocks.map((block, index) => ({
      key: plan.id + '-' + index,
      plan,
      minutes: block.minutes,
      gridColumn: `${block.from} / ${block.until}`,
      isLast: endsInView && index === blocks.length - 1,
      isCopy: plan.id === 'copy',
      label: [t('planning.planLabel', { hours: hours(block.minutes), period: formatRange(plan) }), plan.description].filter(Boolean).join(', ')
    }))
  ]
}

function formatRange ({ startsOn, endsOn }) {
  const from = moment(startsOn)
  const until = moment(endsOn)
  if (from.isSame(until, 'day')) return until.format('D MMM')
  return from.format(from.isSame(until, 'month') ? 'D' : 'D MMM') + '–' + until.format('D MMM')
}

function toggle (userId) {
  const next = new Set(opened.value)
  if (!next.delete(userId)) {
    next.add(userId)
  }
  opened.value = next
}

function addLabel (day) {
  return props.canEdit && day.status !== 'off' ? t('planning.addOn', { date: moment(day.date).format('D MMM') }) : undefined
}

function addPlan (employee, day, { customerId, budgetId, description } = {}) {
  opened.value = new Set(opened.value).add(employee.id)
  emit('edit', {
    userId: employee.id,
    customerId,
    budgetId,
    description,
    startsOn: day.date,
    endsOn: day.date,
    minutesPerDay: day.freeMinutes > 0 ? day.freeMinutes : planningStore.employmentMinutesOn(employee.id, day.date)
  })
}

function openPlan (plan) {
  if (props.canEdit && !hasJustDragged) {
    emit('edit', planningStore.plans.find(({ id }) => id === plan.id))
  }
}

function dateAt (x, cells) {
  return cells.findLast(cell => cell.left <= x)?.date ?? cells[0].date
}

function startDrag (event, { id }, mode) {
  hasJustDragged = false
  if (!props.canEdit || event.button !== 0) return

  const cells = [...event.currentTarget.closest('.lane-days').querySelectorAll('[data-date]')]
    .map(cell => ({ date: cell.dataset.date, left: cell.getBoundingClientRect().left }))
  const plan = planningStore.plans.find(item => item.id === id)

  drag.value = { plan, preview: plan, mode, cells, from: dateAt(event.clientX, cells), isCopy: false, hasMoved: false, x: event.clientX, y: event.clientY }
  window.addEventListener('pointermove', onDrag)
  window.addEventListener('pointerup', endDrag)
  window.addEventListener('pointercancel', cancelDrag)
  window.addEventListener('keydown', onKey)
  window.addEventListener('keyup', onKey)
}

function onDrag (event) {
  const { plan, mode, cells, from, hasMoved } = drag.value
  const moved = daysBetween(from, dateAt(event.clientX, cells))

  drag.value = {
    ...drag.value,
    x: event.clientX,
    y: event.clientY,
    isCopy: mode === 'move' && event.shiftKey,
    hasMoved: hasMoved || moved !== 0,
    preview: mode === 'resize' ? resizePlan(plan, moved) : moved === 0 ? plan : movePlan(plan, moved, planningStore.employmentMinutesOn)
  }
}

function onKey (event) {
  if (event.key === 'Escape') {
    hasJustDragged = true
    cancelDrag()
  } else if (event.key === 'Shift' && drag.value.mode === 'move') {
    event.preventDefault()
    drag.value = { ...drag.value, isCopy: event.type === 'keydown' }
  }
}

async function endDrag () {
  const { plan, preview, isCopy, hasMoved } = drag.value
  hasJustDragged = hasMoved
  cancelDrag()

  const isUnchanged = preview.startsOn === plan.startsOn && preview.endsOn === plan.endsOn
  if (!hasMoved || isUnchanged) return

  if (plannedDays(preview, planningStore.employmentMinutesOn).length === 0) {
    toast.error(t('planning.noWorkingDays'))
    return
  }

  try {
    await planningStore.savePlan({ ...preview, id: isCopy ? undefined : plan.id })
  } catch {
    toast.error(t('planning.notSaved'))
  }
}

function cancelDrag () {
  stopListening()
  drag.value = null
}

function stopListening () {
  window.removeEventListener('pointermove', onDrag)
  window.removeEventListener('pointerup', endDrag)
  window.removeEventListener('pointercancel', cancelDrag)
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('keyup', onKey)
}
</script>

<style scoped>
.planning-row {
  display: grid;
  grid-template-columns: 244px minmax(0, 1fr);
}

.days {
  display: grid;
}

.lane-days > * {
  grid-row: 1;
}

.addable {
  @apply relative;
}

.addable:enabled:hover::after,
.addable:focus-visible::after {
  content: '+';
  @apply absolute inset-0.5 flex items-center justify-center rounded bg-action-button text-lg font-medium text-white;
}

.day-status {
  @apply my-1.5 mx-0.5 flex flex-col items-center justify-center rounded text-sm font-medium leading-4;
}

.day-status small {
  @apply text-xs font-normal leading-3;
}

.day-status.off {
  @apply m-0 rounded-none;
}

.legend {
  @apply block h-4 w-4 rounded;
}

.full {
  background-color: #E3F4E7;
  color: #35804A;
}

.free {
  background-color: #FCF7E8;
  box-shadow: inset 0 0 0 1px #F4CA64;
  color: #8A6408;
}

.over {
  background-color: #FDE8E8;
  box-shadow: inset 0 0 0 1px #E58A8A;
  color: #D00505;
}

.off {
  @apply bg-filter;
}

.plan-block {
  @apply relative mx-0.5 h-8 self-center truncate rounded pl-2 text-left text-sm font-medium text-white;
  background-color: var(--plan-color);
  touch-action: none;
}

.plan-block.is-copy {
  @apply bg-white;
  border: 2px dashed var(--plan-color);
  color: var(--plan-color);
}

.resize-handle {
  @apply absolute inset-y-0 right-0 w-2.5;
  cursor: ew-resize;
}

.resize-handle::after {
  content: '';
  @apply absolute right-1 rounded-sm bg-white opacity-75;
  top: 9px;
  width: 3px;
  height: 14px;
}

.drag-tooltip {
  @apply pointer-events-none fixed z-30 whitespace-nowrap rounded border border-tooltip-border bg-tooltip px-3 py-2 text-sm text-white;
}
</style>
