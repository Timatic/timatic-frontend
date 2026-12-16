import { test, expect } from './support/api'

const ADMIN_PERMISSIONS = ['budgets.create', 'budgets.update', 'overtimes.approve', 'entries.update_from_others', 'customers.create', 'users.update', 'roles.update']

function signedInWith (permissions) {
  return {
    data: { id: '1', type: 'users', attributes: { givenName: 'Robin', familyName: 'Tester' }, relationships: { team: { data: { id: '3', type: 'teams' } } } },
    included: [
      { id: 'entries.update_in_past_until', type: 'permissions', attributes: { values: { lockedAt: '2026-11-01' } } },
      ...permissions.map(id => ({ id, type: 'permissions', attributes: {} }))
    ]
  }
}

function settings (attributes = {}) {
  return { data: { id: 'settings', type: 'settings', attributes: { defaultHourlyRate: null, descriptionIsOptionalWithTicket: false, ...attributes } } }
}

/**
 * The highlight follows its element frame by frame, so it may still be on its way there.
 */
async function expectHighlightAround (page, target) {
  await expect(async () => {
    const highlight = await page.locator('.introduction-highlight').boundingBox()
    const element = await page.locator(`[data-intro="${target}"]`).boundingBox()

    expect(highlight.x).toBeLessThan(element.x)
    expect(highlight.y).toBeLessThan(element.y)
    expect(highlight.x + highlight.width).toBeGreaterThan(element.x + element.width)
    expect(highlight.y + highlight.height).toBeGreaterThan(element.y + element.height)
  }).toPass({ timeout: 5000 })
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-10T15:00:00+01:00'))
})

test('opens by itself where the installation asks for it, and leaves the page usable', async ({ page, api }) => {
  api.respond('GET /settings', settings({ opensIntroduction: true }))
  api.respond('GET /me', signedInWith([]))

  await page.goto('/?date=2026-12-10')
  const tips = page.getByRole('complementary', { name: 'Tips' })
  await expect(tips).toContainText('Welcome to Timatic')
  await expect(tips).toContainText('1 of 11')
  await expect(tips).toContainText('Creating budgets, accepting overtime and managing users is up to colleagues with more rights')

  await tips.getByRole('button', { name: 'Next' }).click()
  await expect(tips).toContainText('Suggested activities')
  await expect(page.locator('.introduction-highlight')).toBeVisible()
  await expectHighlightAround(page, 'suggestions')

  await page.getByRole('button', { name: 'Calendar' }).click()
  await expect(page.locator('#calendar-container')).toBeVisible()
  await expect(tips).toContainText('Suggested activities')

  await tips.getByRole('button', { name: 'Next' }).click()
  await tips.getByRole('button', { name: 'Next' }).click()
  await tips.getByRole('button', { name: 'Next' }).click()
  await expect(tips).toContainText('Your week')
  await expect(tips).toContainText('Days before 1 November 2026 are locked')
  await expectHighlightAround(page, 'days')

  await tips.getByRole('button', { name: 'Next' }).click()
  await expect(tips).toContainText('Budgets')
  await expect(tips).not.toContainText('Your role can create a budget')
  await tips.getByRole('button', { name: 'Next' }).click()
  await expect(tips).toContainText('Here you see the overtime of your team')
  await expect(tips.getByRole('button', { name: 'Open Overtime' })).toBeVisible()
})

test('tells an admin what their role adds and points at it on its own page', async ({ page, api }) => {
  api.respond('GET /settings', settings({ opensIntroduction: true }))
  api.respond('GET /me', signedInWith(ADMIN_PERMISSIONS))

  await page.goto('/?date=2026-12-10')
  const tips = page.getByRole('complementary', { name: 'Tips' })
  await expect(tips).toContainText('1 of 12')
  await expect(tips).toContainText('your role lets you do what a colleague who only logs time cannot')
  await expect(tips.getByRole('listitem')).toHaveText([
    'create budgets',
    'accept overtime',
    'correct the entries of colleagues',
    'add customers',
    'give colleagues a role and a team',
    'decide what each role may do'
  ])

  for (let step = 1; step < 6; step++) {
    await tips.getByRole('button', { name: 'Next' }).click()
  }
  await expect(tips).toContainText('Your role can create a budget with Create.')
  await expectHighlightAround(page, 'nav-budgets')

  await tips.getByRole('button', { name: 'Open Budgets' }).click()
  await expect(page).toHaveURL(/\/budgets\/$/)
  await expect(tips.getByRole('button', { name: 'Open Budgets' })).toBeHidden()
  await expectHighlightAround(page, 'create-budget')

  await tips.getByRole('button', { name: 'Next' }).click()
  await expect(tips).toContainText('Your role accepts it')
  for (let step = 7; step < 11; step++) {
    await tips.getByRole('button', { name: 'Next' }).click()
  }
  await expect(tips).toContainText('Under Roles you decide which permissions each role has.')
})

test('stays closed once closed, and opens again from the user menu', async ({ page, api }) => {
  api.respond('GET /settings', settings({ opensIntroduction: true }))

  await page.goto('/?date=2026-12-10')
  const tips = page.getByRole('complementary', { name: 'Tips' })
  await tips.getByRole('button', { name: 'Next' }).click()
  await tips.getByRole('button', { name: 'Minimize the tips' }).click()
  await expect(tips).toBeHidden()
  await page.getByRole('button', { name: 'Show the tips again' }).click()
  await expect(tips).toContainText('Suggested activities')

  await tips.getByRole('button', { name: 'Close the tips' }).click()
  await page.reload()
  await expect.poll(() => api.callsTo('GET /settings').length).toBe(2)
  await expect(page.getByText('Robin Tester')).toBeVisible()
  await expect(tips).toBeHidden()

  await page.getByText('Robin Tester').click()
  await page.getByRole('button', { name: 'Show tips' }).click()
  await expect(tips).toContainText('Welcome to Timatic')
})

test('does not open by itself where the installation does not ask for it', async ({ page, api }) => {
  await page.goto('/?date=2026-12-10')
  await expect.poll(() => api.callsTo('GET /settings').length).toBe(1)
  await expect(page.getByText('Robin Tester')).toBeVisible()

  await expect(page.getByRole('complementary', { name: 'Tips' })).toBeHidden()
  await expect(page.locator('.introduction-highlight')).toBeHidden()
})
