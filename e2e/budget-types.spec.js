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
  await page.getByRole('cell', { name: 'Count in the balance' }).click()
  await page.getByLabel('Unused hours expire at the end of a period').check()
  await page.getByRole('button', { name: 'Submit' }).click()

  await expect(page.getByRole('cell', { name: 'Expire' })).toBeVisible()
  expect(api.callsTo('PATCH /budget-types/support')[0].body.data.attributes).toMatchObject({ title: 'Support', unusedHoursExpire: true })
})

test('only lets the other settings change once customers have budgets of the type', async ({ page, api }) => {
  const attributes = { title: 'Support', renewalFrequencies: ['monthly'], financialSettingsLocked: true }
  api.respond('GET /me', currentUser({ permissions: ['budget-types.create', 'budget-types.update'] }))
  api.respond('GET /budget-types', { data: [budgetType({ id: 'support', attributes })] })
  api.respond('PATCH /budget-types/support', { data: budgetType({ id: 'support', attributes: { ...attributes, isArchived: true } }) })

  await page.goto('/admin/budget-types/')
  await page.getByRole('cell', { name: 'Support' }).click()

  await expect(page.getByText('Customers have budgets of this type')).toBeVisible()
  await expect(page.getByLabel('Monthly')).toBeDisabled()
  await expect(page.getByLabel('Unused hours expire at the end of a period')).toBeDisabled()
  await expect(page.getByLabel('A total price')).toBeDisabled()
  await page.getByLabel('Archived: no new budgets of this type').check()
  await page.getByRole('button', { name: 'Submit' }).click()

  await expect(page.getByText('Budget type saved')).toBeVisible()
  expect(api.callsTo('PATCH /budget-types/support')[0].body.data.attributes).toMatchObject({ isArchived: true })
})

test('creates a budget type whose hours count in the balance', async ({ page, api }) => {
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

test('shows the balance to date of a budget beside the hours of a single period', async ({ page, api }) => {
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
      { id: 'feb', type: 'periods', attributes: { budgetTitle: 'Support contract', startDate: '2026-01-31T23:00:00Z', endDate: '2026-02-28T22:59:59Z', initialMinutes: 600, remainingMinutes: 300, balanceMinutes: 300, spentMinutes: 300, ticketCount: 1, totalPrice: 1000 } },
      { id: 'mar', type: 'periods', attributes: { budgetTitle: 'Support contract', startDate: '2026-02-28T23:00:00Z', endDate: '2026-03-31T21:59:59Z', initialMinutes: 600, remainingMinutes: 480, balanceMinutes: 780, spentMinutes: 120, ticketCount: 1, totalPrice: 1000 } }
    ]
  })

  await page.goto('/budgets/5/')

  const balance = page.getByText('Balance to date').locator('..')
  await expect(page.locator('.active-date')).toContainText('March 2026')
  await expect(page.getByText('8:00', { exact: true })).toBeVisible()
  await expect(balance).toContainText('13:00')

  await page.getByText('February 2026').click()
  await expect(page.getByText('5:00', { exact: true })).toBeVisible()
  await expect(balance).toContainText('13:00')
})
