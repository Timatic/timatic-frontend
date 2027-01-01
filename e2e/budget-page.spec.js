import { test, expect } from './support/api'

test('shows the entries of a budget on its page', async ({ page, api }) => {
  await page.clock.setFixedTime(new Date('2026-12-10T15:00:00+01:00'))
  api.respond('GET /budgets/11', {
    data: {
      id: '11',
      type: 'budgets',
      attributes: { title: 'Website support', budgetTypeId: 'support', customerId: '7', startedAt: '2026-01-01T00:00:00.000000Z', endedAt: '2026-12-31T00:00:00.000000Z', renewalFrequency: 'monthly', isArchived: false },
      relationships: { customer: { data: { id: '7', type: 'customers' } } }
    },
    included: []
  })
  api.respond('GET /budgets/11/periods', {
    data: [{
      id: '11-2026-12',
      type: 'periods',
      attributes: { budgetTitle: 'Website support', startDate: '2026-12-01T00:00:00.000000Z', endDate: '2026-12-31T00:00:00.000000Z', initialMinutes: 600, remainingMinutes: 570, spentMinutes: 30 }
    }]
  })
  api.respond('GET /entries', {
    data: [{
      id: '900',
      type: 'entries',
      attributes: { ticketNumber: 'TIC-9', ticketTitle: 'Login fails on Safari', userFullName: 'Robin Tester', startedAt: '2026-12-09T09:00:00+01:00', endedAt: '2026-12-09T09:30:00+01:00', minutesSpent: 30 },
      relationships: { customer: { data: { id: '7', type: 'customers' } } }
    }],
    included: []
  })

  await page.goto('/budgets/11')

  await expect(page.locator('.vgt-table')).toContainText('Login fails on Safari')
  expect(api.callsTo('GET /entries')[0].query).toContain('filter[budgetId]=11')
})
