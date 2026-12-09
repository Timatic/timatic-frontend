<template>
  <AdminPage>
    <div class="text-2xl leading-8 font-bold">
      {{ $t('admin.usage.title') }}
    </div>
    <p class="text-label pb-6">
      {{ $t('admin.usage.intro') }}
    </p>

    <div class="bg-white rounded-lg shadow-standard p-6 mb-6">
      <div class="flex justify-between items-baseline pb-4">
        <div class="text-lg font-medium text-table-title">
          {{ $t('admin.usage.perMonth') }}
        </div>
        <div class="text-sm text-label">
          {{ $t('admin.usage.openMonthHint') }}
        </div>
      </div>
      <div class="h-48">
        <canvas ref="chartCanvas" />
      </div>
    </div>

    <div class="bg-white rounded-lg shadow-standard p-6">
      <div class="flex justify-between items-center pb-4">
        <div class="text-lg font-medium text-table-title">
          {{ $t('admin.usage.activeIn', { month: period.format('MMMM YYYY'), count: rows.length }) }}
        </div>
        <month-picker @update:model-value="setPeriod" />
      </div>
      <vue-good-table
        :columns="columns"
        :rows="rows"
        :sort-options="{ enabled: true, initialSortBy: { field: 'firstActivityAt', type: 'asc' } }"
      />
    </div>
  </AdminPage>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import moment from 'moment'
import Chart from 'chart.js/auto'
import { useUsageStore } from '~/stores/usage'
import { useUsersStore } from '~/stores/users'
import { useTeamsStore } from '~/stores/teams'

useHead({ title: 'Usage - Timatic' })

const { t } = useI18n()
const usageStore = useUsageStore()
const usersStore = useUsersStore()
const teamsStore = useTeamsStore()

const period = ref(moment().startOf('month'))
const chartCanvas = ref(null)
let chart = null

const columns = computed(() => [
  { label: t('admin.usage.user'), field: 'name' },
  { label: t('admin.usage.team'), field: 'teamName' },
  {
    label: t('admin.usage.firstActivity'),
    field: 'firstActivityAt',
    type: 'number',
    formatFn: value => moment(value).format('D MMMM HH:mm')
  }
])

const rows = computed(() => usageStore.activeUsers.map((activeUser) => {
  const user = usersStore.collection.firstWhere('id', activeUser.userId)

  return {
    name: user?.fullName ?? t('admin.usage.unknownUser', { id: activeUser.userId }),
    teamName: teamsStore.getById(user?.teamId)?.name ?? '',
    firstActivityAt: activeUser.firstActivityAt.valueOf()
  }
}))

async function setPeriod (value) {
  period.value = moment(value).startOf('month')
  await usageStore.fetchActiveUsers(period.value)
}

function drawChart () {
  const totals = usageStore.totals
  const data = {
    labels: totals.map(total => moment(total.period, 'YYYY-MM').format('MMM')),
    datasets: [{
      data: totals.map(total => total.activeUsers),
      // An open month is still counting, so it is drawn lighter than the closed ones
      backgroundColor: totals.map(total => total.isClosed ? '#5BB46F' : '#BFE3C7'),
      borderRadius: 4,
      maxBarThickness: 56
    }]
  }

  if (chart) {
    chart.data = data
    chart.update()
    return
  }

  chart = new Chart(chartCanvas.value, {
    type: 'bar',
    data,
    options: {
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#EAF0F6' } }
      }
    }
  })
}

watch(() => usageStore.totals, drawChart)

onMounted(async () => {
  await Promise.all([usageStore.fetchTotals(), usageStore.fetchActiveUsers(period.value)])
  drawChart()
})

onBeforeUnmount(() => chart?.destroy())
</script>
