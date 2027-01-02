import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getTimaticApi } from '~/utils/timaticApi'

const parse = ({ id, attributes }) => ({ id, ...attributes })

async function fetchAllPages (url, params = {}) {
  const items = []
  let response
  do {
    response = await getTimaticApi().$get(url, {
      params: { ...params, page: { size: 1000, number: (response?.meta.currentPage ?? 0) + 1 } }
    })
    items.push(...response.data.map(parse))
  } while (response.meta.currentPage < response.meta.lastPage)
  return items
}

export const usePlanningStore = defineStore('planning', () => {
  const plans = ref([])
  const employmentHours = ref([])
  const budgetPlanning = ref({ year: null, months: [], periods: {} })

  const employmentHoursByUser = computed(() => {
    const byUser = {}
    for (const week of [...employmentHours.value].sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))) {
      (byUser[week.userId] ??= []).push(week)
    }
    return byUser
  })

  function employmentMinutesOn (userId, date) {
    const week = employmentHoursByUser.value[userId]?.find(({ effectiveFrom }) => effectiveFrom <= date)
    return week?.minutesPerWeekday[(new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7] ?? 0
  }

  async function fetchEmploymentHours () {
    employmentHours.value = await fetchAllPages('employment-hours')
  }

  let latestPlansRequest = 0
  async function fetchPlans (from, until) {
    const request = ++latestPlansRequest
    const fetched = await fetchAllPages('plans', { filter: { startsOn: { lte: until }, endsOn: { gte: from } } })
    if (request === latestPlansRequest) {
      plans.value = fetched
    }
  }

  let latestBudgetsRequest = 0
  async function fetchBudgetPlanning (year) {
    const request = ++latestBudgetsRequest
    const firstYear = Math.min(year, new Date().getFullYear())
    const years = year > firstYear ? Array.from({ length: year - firstYear + 1 }, (_, index) => firstYear + index) : [year]
    const responses = await Promise.all(years.map(planned => getTimaticApi().$get('budget-planning-months', { params: { filter: { year: planned } } })))
    const months = responses.flatMap(({ data }) => data.map(parse))

    const budgetIds = [...new Set(months.filter(month => month.year === year).map(({ budgetId }) => budgetId))]
    const periods = Object.fromEntries(await Promise.all(budgetIds.map(async (budgetId) => {
      const response = await getTimaticApi().$get(`budgets/${budgetId}/periods`, { params: { until: year + '-12-31' } })
      return [budgetId, response.data.map(parse)]
    })))

    if (request === latestBudgetsRequest) {
      budgetPlanning.value = { year, months, periods }
    }
  }

  async function savePlan ({ id, userId, customerId, budgetId, startsOn, endsOn, minutesPerDay, description = null }) {
    const body = { data: { type: 'plans', attributes: { userId, customerId, budgetId, startsOn, endsOn, minutesPerDay, description } } }
    const before = plans.value

    if (id) {
      plans.value = plans.value.map(plan => plan.id === id ? { ...plan, ...body.data.attributes } : plan)
    }

    try {
      const response = id
        ? await getTimaticApi().$patch('plans/' + id, body)
        : await getTimaticApi().$post('plans', body)
      const saved = parse(response.data)
      plans.value = [...plans.value.filter(plan => plan.id !== saved.id), saved]
    } catch (error) {
      plans.value = before
      throw error
    }
  }

  async function deletePlan (id) {
    await getTimaticApi().$delete('plans/' + id)
    plans.value = plans.value.filter(plan => plan.id !== id)
  }

  return {
    plans,
    employmentHours,
    budgetPlanning,
    employmentMinutesOn,
    fetchEmploymentHours,
    fetchPlans,
    fetchBudgetPlanning,
    savePlan,
    deletePlan
  }
})
