import { test, expect } from './support/api'
import { currentUser } from './support/factories'

test('hides Admin from whoever cannot change anything there', async ({ page, api }) => {
  api.respond('GET /me', currentUser({ permissions: ['users.read'] }))

  await page.goto('/budgets/')

  await expect(page.getByText('Robin Tester')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Admin' })).toBeHidden()
})

test('opens the first Admin section someone can change', async ({ page, api }) => {
  api.respond('GET /me', currentUser({ permissions: ['roles.update'] }))
  api.respond('GET /roles', { data: [] })

  await page.goto('/budgets/')
  await expect(page.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin/roles/')
  await page.goto('/admin/')

  await expect(page).toHaveURL('/admin/roles/')
})
