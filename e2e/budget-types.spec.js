import { test, expect } from './support/api'
import { currentUser, budgetType } from './support/factories'

test('lets the unused hours of a budget type expire', async ({ page, api }) => {
  api.respond('GET /me', currentUser({ permissions: ['budget-types.create', 'budget-types.update'] }))
  api.respond('GET /budget-types', { data: [budgetType({ id: 'support', attributes: { title: 'Support', renewalFrequencies: ['monthly'] } })] })
  api.respond('PATCH /budget-types/support', () => {
    const saved = budgetType({ id: 'support', attributes: { title: 'Support', renewalFrequencies: ['monthly'], unusedHoursExpire: true } })
    api.respond('GET /budget-types', { data: [saved] })
    return { data: saved }
  })

  await page.goto('/admin/budget-types/')
  await page.getByRole('cell', { name: 'Carry over' }).click()
  await page.getByLabel('Unused hours expire at the end of a period').check()
  await page.getByRole('button', { name: 'Submit' }).click()

  await expect(page.getByRole('cell', { name: 'Expire' })).toBeVisible()
  expect(api.callsTo('PATCH /budget-types/support')[0].body.data.attributes).toMatchObject({ title: 'Support', unusedHoursExpire: true })
})

test('creates a budget type whose hours carry over', async ({ page, api }) => {
  api.respond('GET /me', currentUser({ permissions: ['budget-types.create', 'budget-types.update'] }))
  api.respond('POST /budget-types', { data: budgetType({ id: 'prepaid_card' }) })

  await page.goto('/admin/budget-types/')
  await page.getByRole('button', { name: 'New budget type' }).click()
  await expect(page.getByLabel('Unused hours expire at the end of a period')).toBeHidden()
  await page.getByLabel('Title *').fill('Prepaid card')
  await page.getByLabel('Monthly').check()
  await page.getByRole('button', { name: 'Submit' }).click()

  await expect(page.getByText('Budget type saved')).toBeVisible()
  expect(api.callsTo('POST /budget-types')[0].body.data.attributes).toMatchObject({
    title: 'Prepaid card',
    renewalFrequencies: ['monthly'],
    unusedHoursExpire: false
  })
})

test('shows the hours a budget carried over and what was spent in the period itself', async ({ page, api }) => {
  await page.clock.setFixedTime(new Date('2026-03-10T12:00:00+01:00'))
  api.respond('GET /budget-types', { data: [budgetType({ id: 'support', attributes: { title: 'Support', renewalFrequencies: ['monthly'] } })] })
  api.respond('GET /budgets/5', {
    data: {
      id: '5',
      type: 'budgets',
      attributes: { budgetTypeId: 'support', customerId: '7', title: 'Support contract', initialMinutes: 600, totalPrice: 1000, renewalFrequency: 'monthly', startedAt: '2026-01-31T23:00:00Z', endedAt: '2026-12-30T23:00:00Z', isArchived: false, showToCustomer: true },
      relationships: { allowedUsers: { data: [] } }
    },
    included: []
  })
  api.respond('GET /budgets/5/periods', {
    data: [
      { id: 'feb', type: 'periods', attributes: { budgetTitle: 'Support contract', startDate: '2026-01-31T23:00:00Z', endDate: '2026-02-28T22:59:59Z', initialMinutes: 600, carriedMinutes: 0, remainingMinutes: 300, spentMinutes: 300, ticketCount: 1, totalPrice: 1000 } },
      { id: 'mar', type: 'periods', attributes: { budgetTitle: 'Support contract', startDate: '2026-02-28T23:00:00Z', endDate: '2026-03-31T21:59:59Z', initialMinutes: 600, carriedMinutes: 300, remainingMinutes: 780, spentMinutes: 120, ticketCount: 1, totalPrice: 1000 } }
    ]
  })

  await page.goto('/budgets/5/')

  await expect(page.getByText('Carried over').locator('..')).toContainText('5:00')
  await expect(page.locator('.active-date')).toContainText('2h')
})
