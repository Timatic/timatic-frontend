import { defineStore } from 'pinia'
import { ref } from 'vue'
import moment from 'moment'
import { getTimaticApi } from '~/utils/timaticApi'

/**
 * Active users per month: anyone with at least one entry or event in it. Closed months come from a
 * snapshot taken on the 1st, so their count no longer changes when an entry is edited afterwards.
 */
export const useUsageStore = defineStore('usage', () => {
  const totals = ref([])
  const activeUsers = ref([])

  async function fetchTotals (months = 6) {
    const to = moment().startOf('month')
    const from = to.clone().subtract(months - 1, 'months')
    const response = await getTimaticApi().$get('active-user-totals', {
      params: { filter: { from: from.format('YYYY-MM'), to: to.format('YYYY-MM') } }
    })
    totals.value = response.data.map(item => item.attributes)
  }

  async function fetchActiveUsers (period) {
    const response = await getTimaticApi().$get('active-users', {
      params: { filter: { period: moment(period).format('YYYY-MM') } }
    })
    activeUsers.value = response.data.map(item => ({
      ...item.attributes,
      firstActivityAt: moment(item.attributes.firstActivityAt)
    }))
  }

  return { totals, activeUsers, fetchTotals, fetchActiveUsers }
})
