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
  api.respond('GET /tracked-domains', { data: [] })
  api.respond('POST /customers/7/share-link', {
    data: { id: '7', type: 'customer-share-links', attributes: { token: 'secret-token', url: 'https://app.timatic.test/shared-customers/7#secret-token' } }
  })

  await page.goto('/customers/7')
  await page.getByRole('button', { name: 'Share' }).click()

  await expect(page.locator('.modal li')).toHaveText(['Website support'])
  await page.getByRole('button', { name: 'Create link' }).click()

  await expect(page.locator('.modal input')).toHaveValue('https://app.timatic.test/shared-customers/7#secret-token')
  expect(api.callsTo('POST /customers/7/share-link')).toHaveLength(1)
})
