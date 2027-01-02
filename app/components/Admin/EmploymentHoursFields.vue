<template>
  <fieldset>
    <legend class="text-sm leading-5">{{ $t('admin.users.employmentHours') }}</legend>
    <p class="pb-2 text-xs text-label">{{ $t('admin.users.employmentHoursHelp') }}</p>
    <div v-if="weeks.length" class="week text-xs text-label">
      <span>{{ $t('admin.users.effectiveFrom') }}</span>
      <span v-for="weekday in 7" :key="weekday" class="text-center">{{ weekdayLabel(weekday) }}</span>
    </div>
    <div v-for="(week, index) in weeks" :key="week.id ?? 'new-' + index" class="week mb-2" data-test="standard-week">
      <date-picker
        v-model:value="week.effectiveFrom"
        type="date"
        style="width: 100%"
        value-type="YYYY-MM-DD"
        format="DD-MM-YYYY"
        :clearable="false"
        :input-attr="{ 'aria-label': $t('admin.users.effectiveFrom') }"
      />
      <input
        v-for="weekday in 7"
        :key="weekday"
        v-model.number="week.hours[weekday - 1]"
        type="number"
        min="0"
        max="24"
        step="0.25"
        required
        :aria-label="weekdayLabel(weekday)"
        class="field text-right"
      >
      <button type="button" :aria-label="$t('admin.users.deleteEmploymentHours', { date: moment(week.effectiveFrom).format('DD-MM-YYYY') })" @click="remove(index)">
        <TrashIcon />
      </button>
    </div>
    <button type="button" class="text-action-button" @click="add">+ {{ $t('admin.users.addEmploymentHours') }}</button>
  </fieldset>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import moment from 'moment'
import DatePicker from 'vue-datepicker-next'
import TrashIcon from '~/assets/svg/trash.svg'
import { getTimaticApi } from '~/utils/timaticApi'
import { DATE_FORMAT } from '~/utils/planning'

const props = defineProps({
  userId: { type: String, required: true }
})

const weeks = ref([])
const removedIds = ref([])

onMounted(async () => {
  const response = await getTimaticApi().$get('employment-hours', { params: { filter: { userId: props.userId } } })
  weeks.value = response.data.map(({ id, attributes }) => ({
    id,
    effectiveFrom: attributes.effectiveFrom,
    hours: attributes.minutesPerWeekday.map(minutes => minutes / 60)
  }))
})

function weekdayLabel (weekday) {
  return moment().isoWeekday(weekday).format('ddd')
}

function add () {
  weeks.value.unshift({
    effectiveFrom: moment().format(DATE_FORMAT),
    hours: weeks.value.length ? [...weeks.value[0].hours] : [8, 8, 8, 8, 8, 0, 0]
  })
}

function remove (index) {
  const [week] = weeks.value.splice(index, 1)
  if (week.id) {
    removedIds.value.push(week.id)
  }
}

async function save () {
  while (removedIds.value.length) {
    await getTimaticApi().$delete('employment-hours/' + removedIds.value[0])
    removedIds.value.shift()
  }

  for (const week of weeks.value) {
    const body = {
      data: {
        type: 'employmentHours',
        attributes: {
          userId: props.userId,
          effectiveFrom: week.effectiveFrom,
          minutesPerWeekday: week.hours.map(hours => Math.round(hours * 60))
        }
      }
    }
    if (week.id) {
      await getTimaticApi().$patch('employment-hours/' + week.id, body)
    } else {
      week.id = (await getTimaticApi().$post('employment-hours', body)).data.id
    }
  }
}

defineExpose({ save })
</script>

<style scoped>
.week {
  display: grid;
  grid-template-columns: 150px repeat(7, minmax(0, 1fr)) 24px;
  align-items: center;
  gap: 6px;
}

.field {
  @apply h-8 w-full rounded border border-input-border px-2;
}
</style>
