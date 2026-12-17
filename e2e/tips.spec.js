import { test, expect } from './support/api'
import { currentUser } from './support/factories'

const OPENS_TIPS = { data: { id: 'settings', type: 'settings', attributes: { opensIntroduction: true } } }

test('shows every tip of a page once', async ({ page, api }) => {
  api.respond('GET /settings', OPENS_TIPS)
  const tips = page.getByRole('complementary', { name: 'Tips' })

  await page.goto('/budgets/')
  await expect(tips).toContainText('1 of 1')
  await tips.getByRole('button', { name: 'Done' }).click()
  await expect(tips).toBeHidden()

  await page.reload()
  await expect(page.getByText('Robin Tester')).toBeVisible()
  await expect(tips).toBeHidden()
})

test('goes back to the previous tip', async ({ page, api }) => {
  api.respond('GET /settings', OPENS_TIPS)
  const tips = page.getByRole('complementary', { name: 'Tips' })

  await page.goto('/')
  await tips.getByRole('button', { name: 'Next' }).click()
  await expect(tips).toContainText('Suggested activities')
  await tips.getByRole('button', { name: 'Previous' }).click()

  await expect(tips).toContainText('Welcome to Timatic')
})

for (const { role, permissions, text } of [
  { role: 'someone who can create budgets', permissions: ['budgets.create'], text: 'You can create a budget on this page' },
  { role: 'someone who cannot create budgets', permissions: [], text: 'You can view all existing budgets' }
]) {
  test(`tells ${role} what they can do with budgets`, async ({ page, api }) => {
    api.respond('GET /settings', OPENS_TIPS)
    api.respond('GET /me', currentUser({ permissions }))

    await page.goto('/budgets/')

    await expect(page.getByRole('complementary', { name: 'Tips' })).toContainText(text)
  })
}

test('moves the tips next to their element until the page changes', async ({ page, api }) => {
  api.respond('GET /settings', OPENS_TIPS)
  const tips = page.getByRole('complementary', { name: 'Tips' })
  const tipsOnPage = page.locator('.v-popper__popper--shown').filter({ has: tips })

  await page.goto('/')
  await tips.getByRole('button', { name: 'Next' }).click()
  await tips.getByRole('button', { name: 'Show on page' }).click()
  await expect(tipsOnPage).toContainText('Suggested activities')
  await tips.getByRole('button', { name: 'Next' }).click()
  await expect(tipsOnPage).toContainText('Connect as many sources as you can')

  await page.getByText('Budgets', { exact: true }).click()
  await expect(tips).toContainText('Budgets')
  await expect(tipsOnPage).toHaveCount(0)
})

test('stays minimized after a reload', async ({ page, api }) => {
  api.respond('GET /settings', OPENS_TIPS)
  const tips = page.getByRole('complementary', { name: 'Tips' })

  await page.goto('/budgets/')
  await tips.getByRole('button', { name: 'Minimize the tips' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Show the tips again' }).click()

  await expect(tips).toBeVisible()
})

test('opens tips only on request where the installation does not open them', async ({ page, api }) => {
  const tips = page.getByRole('complementary', { name: 'Tips' })

  await page.goto('/budgets/')
  await expect.poll(() => api.callsTo('GET /settings')).toHaveLength(1)
  await page.getByText('Robin Tester').click()
  await expect(tips).toBeHidden()
  await page.getByRole('button', { name: 'Show tips' }).click()

  await expect(tips).toContainText('Budgets')
})
