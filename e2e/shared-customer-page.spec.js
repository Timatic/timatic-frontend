import { test, expect } from './support/api'

function budget ({ id, budgetTypeId, renewalFrequency }) {
  return {
    id,
    type: 'budgets',
    attributes: {
      budgetTypeId,
      customerId: '7',
      showToCustomer: true,
      title: 'Budget ' + id,
      description: null,
      startedAt: '2026-01-01T00:00:00.000000Z',
      endedAt: '2026-12-31T00:00:00.000000Z',
      initialMinutes: 600,
      isArchived: false,
      renewalFrequency
    },
    relationships: {
      customer: { data: { id: '7', type: 'customers' } },
      budgetType: { data: { id: budgetTypeId, type: 'budgetTypes' } }
    }
  }
}

function period ({ id, budgetTitle }) {
  return {
    id,
    type: 'periods',
    attributes: {
      budgetTitle,
      budgetDescription: 'Shared with the customer',
      startDate: '2026-12-01T00:00:00.000000Z',
      endDate: '2026-12-31T00:00:00.000000Z',
      initialMinutes: 600,
      remainingMinutes: 480,
      spentMinutes: 120,
      ticketCount: 2
    }
  }
}

test('shows every shared budget of the customer, reading the api with the token from the link', async ({ page, api }) => {
  await page.clock.setFixedTime(new Date('2026-12-10T15:00:00+01:00'))
  api.respond('GET /budgets', {
    data: [
      budget({ id: '11', budgetTypeId: 'support', renewalFrequency: 'monthly' }),
      budget({ id: '12', budgetTypeId: 'project', renewalFrequency: null }),
      budget({ id: '13', budgetTypeId: 'project', renewalFrequency: null })
    ],
    included: [
      { id: '7', type: 'customers', attributes: { name: 'Acme' } },
      { id: 'support', type: 'budgetTypes', attributes: { title: 'Support', renewalFrequencies: ['monthly'] } },
      { id: 'project', type: 'budgetTypes', attributes: { title: 'Project', renewalFrequencies: [] } }
    ]
  })
  api.respond('GET /budgets/11/periods', { data: [period({ id: '11-2026-12', budgetTitle: 'Website support' })] })
  api.respond('GET /budgets/12/periods', { data: [period({ id: '12-2026', budgetTitle: 'New webshop' })] })
  api.respond('GET /budgets/13/periods', { data: [period({ id: '13-2026', budgetTitle: 'Accessibility audit' })] })
  api.respond('GET /budget-time-spent-totals/', { data: [] })

  await page.goto('/shared-customers/7#secret-token')

  await expect(page.getByText('Website support', { exact: true })).toBeVisible()
  await expect(page.getByText('New webshop', { exact: true })).toBeVisible()
  await expect(page.getByText('Accessibility audit', { exact: true })).toBeVisible()
  await expect(page.getByText('Acme')).toHaveCount(3)
  await expect.poll(() => api.callsTo('GET /budget-time-spent-totals/').length).toBe(2)
  // Chart.js styles the canvas it draws on, so each one-time budget must have drawn on its own
  for (const canvas of await page.locator('canvas').all()) {
    await expect(canvas).toHaveAttribute('style', /box-sizing/)
  }
  await expect(page.locator('canvas')).toHaveCount(2)
  for (const { call, headers } of api.calls) {
    expect(headers['x-share-token'], call).toBe('secret-token')
    expect(headers.authorization, call).toBeUndefined()
  }
})
