import { test, expect } from './support/api'

test('creates a share link for a customer and lists the budgets it shows', async ({ page, api }) => {
  api.respond('GET /me', {
    data: { id: '1', type: 'users', attributes: { givenName: 'Robin', familyName: 'Tester' }, relationships: { team: { data: null } } },
    included: [
      { id: 'entries.update_in_past_until', type: 'permissions', attributes: { values: { lockedAt: '2026-11-01' } } },
      { id: 'customers.update', type: 'permissions', attributes: {} }
    ]
  })
  api.respond('GET /budgets', {
    data: [
      { id: '11', type: 'budgets', attributes: { title: 'Website support', customerId: '7', showToCustomer: true, isArchived: false }, relationships: { customer: { data: { id: '7', type: 'customers' } } } },
      { id: '12', type: 'budgets', attributes: { title: 'Internal notes', customerId: '7', showToCustomer: false, isArchived: false }, relationships: { customer: { data: { id: '7', type: 'customers' } } } }
    ],
    included: [],
    meta: { lastPage: 1 }
  })
  api.respond('GET /settings', {
    data: { id: 'settings', type: 'settings', attributes: { defaultHourlyRate: null, descriptionIsOptionalWithTicket: false, budgetPortalIsEnabled: true } }
  })
  api.respond('GET /tracked-domains', { data: [] })
  api.respond('POST /customers/7/share-link', {
    data: { id: '7', type: 'customer-share-links', attributes: { url: 'https://app.timatic.test/budget-portal#secret-token' } }
  })

  await page.goto('/customers/7')
  await page.getByRole('button', { name: 'Share' }).click()

  await expect(page.locator('.modal li')).toHaveText(['Website support'])
  await page.getByRole('button', { name: 'Create link' }).click()

  await expect(page.locator('.modal input')).toHaveValue('https://app.timatic.test/budget-portal#secret-token')
  expect(api.callsTo('POST /customers/7/share-link')).toHaveLength(1)
})

test('hides the share button while the budget portal is disabled', async ({ page, api }) => {
  api.respond('GET /me', {
    data: { id: '1', type: 'users', attributes: { givenName: 'Robin', familyName: 'Tester' }, relationships: { team: { data: null } } },
    included: [
      { id: 'entries.update_in_past_until', type: 'permissions', attributes: { values: { lockedAt: '2026-11-01' } } },
      { id: 'customers.update', type: 'permissions', attributes: {} },
      { id: 'customers.delete', type: 'permissions', attributes: {} }
    ]
  })
  api.respond('GET /budgets', { data: [], included: [], meta: { lastPage: 1 } })
  api.respond('GET /tracked-domains', { data: [] })

  await page.goto('/customers/7')

  await expect(page.getByRole('button', { name: 'Delete' })).toBeVisible()
  await expect.poll(() => api.callsTo('GET /settings').length).toBe(1)
  await expect(page.getByRole('button', { name: 'Share' })).toHaveCount(0)
})
