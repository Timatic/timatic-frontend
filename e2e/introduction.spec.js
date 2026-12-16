import { test, expect } from './support/api'
import { entrySuggestion, activity } from './support/factories'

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

async function next (tips, times = 1) {
  for (let step = 0; step < times; step++) {
    await tips.getByRole('button', { name: 'Next' }).click()
  }
}

/**
 * Beside the element on any side, without covering it, with the arrow aimed at it. The panel
 * follows its element frame by frame, so it may still be on its way there.
 */
async function expectPointingAt (page, target) {
  await expect(async () => {
    const panel = await page.getByRole('complementary', { name: 'Tips' }).boundingBox()
    const arrow = await page.locator('.introduction-arrow').boundingBox()
    const element = await page.locator(`[data-intro="${target}"]`).boundingBox()
    const isAboveOrBelow = panel.y >= element.y + element.height || panel.y + panel.height <= element.y
    const isBeside = panel.x >= element.x + element.width || panel.x + panel.width <= element.x

    expect(isAboveOrBelow || isBeside).toBe(true)
    if (isAboveOrBelow) {
      expect(arrow.x + arrow.width / 2).toBeGreaterThan(element.x)
      expect(arrow.x + arrow.width / 2).toBeLessThan(element.x + element.width)
    } else {
      expect(arrow.y + arrow.height / 2).toBeGreaterThan(element.y)
      expect(arrow.y + arrow.height / 2).toBeLessThan(element.y + element.height)
    }
  }).toPass({ timeout: 5000 })
}

async function expectInItsCorner (page) {
  await expect(page.locator('.introduction-arrow')).toHaveCount(0)
  const panel = await page.getByRole('complementary', { name: 'Tips' }).boundingBox()
  const viewport = page.viewportSize()
  expect(viewport.width - (panel.x + panel.width)).toBeLessThan(30)
  expect(viewport.height - (panel.y + panel.height)).toBeLessThan(30)
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-10T15:00:00+01:00'))
})

test('tells someone who only logs time who does what, and points at a tip only when asked', async ({ page, api }) => {
  api.respond('GET /settings', settings({ opensIntroduction: true }))
  api.respond('GET /me', signedInWith([]))

  await page.goto('/?date=2026-12-10')
  const tips = page.getByRole('complementary', { name: 'Tips' })
  await expect(tips).toContainText('Welcome to Timatic')
  await expect(tips).toContainText('1 of 11')
  await expect(tips).toContainText('Account managers create budgets, team leads accept overtime')
  await expect(page.getByRole('link', { name: 'Admin' })).toHaveCount(0)

  await next(tips)
  await expect(tips).toContainText('Suggested activities')
  await expectInItsCorner(page)
  await page.getByRole('button', { name: 'Calendar' }).click()
  await expect(page.locator('#calendar-container')).toBeVisible()

  await tips.getByRole('button', { name: 'Show on page' }).click()
  await expectPointingAt(page, 'suggestions')
  await expect(tips.getByRole('button', { name: 'Show on page' })).toHaveCount(0)

  await next(tips)
  await expect(tips).toContainText('Manage sources shows')
  await expectPointingAt(page, 'sources')

  await next(tips, 2)
  await expect(tips).toContainText('Days before 1 November 2026 are locked')
  await expectPointingAt(page, 'days')

  await next(tips)
  await expect(tips).toContainText('Account managers create budgets on this page. You can view all existing budgets.')
  await expect(tips).not.toContainText('You can create a budget')
  await expectInItsCorner(page)

  await tips.getByRole('button', { name: 'Show on Budgets' }).click()
  await expect(page).toHaveURL(/\/budgets\/$/)
  await expectPointingAt(page, 'page-title')

  await next(tips)
  await expect(tips).toContainText('Team leads accept it. Here you see the overtime of your team')
  await expectInItsCorner(page)
  await expect(tips.getByRole('button', { name: 'Show on Overtime' })).toBeVisible()

  await next(tips)
  await expect(tips).toContainText('You can change your own entries. Finance and admins correct those of colleagues.')
  await next(tips)
  await expect(tips).toContainText('Admins add customers and their tracked domains. You can look them up.')
  await next(tips, 2)
  await expect(tips).toContainText('That\'s it')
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
  await expect(page.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin/users/')

  await next(tips, 5)
  await expect(tips).toContainText('You can create a budget on this page with Create.')
  await expect(tips).toContainText('On the page of a budget you can also edit or close it.')
  await tips.getByRole('button', { name: 'Show on Budgets' }).click()
  await expect(page).toHaveURL(/\/budgets\/$/)
  await expectPointingAt(page, 'create-budget')

  await next(tips)
  await expect(tips).toContainText('You accept it: pick a team, select the overtime and press Accept.')
  await next(tips)
  await expect(tips).toContainText('You can also correct the entries of colleagues.')
  await next(tips)
  await expect(tips).toContainText('You can add a customer on this page with New customer.')
  await next(tips, 2)
  await expect(tips).toContainText('Under Roles you decide which permissions each role has.')
  await tips.getByRole('button', { name: 'Show on page' }).click()
  await expectPointingAt(page, 'nav-admin')
})

test('points at the suggestion cards rather than the column around them', async ({ page, api }) => {
  api.respond('GET /settings', settings({ opensIntroduction: true }))
  api.respond('GET /entry-suggestions', {
    data: [entrySuggestion({ id: '50', activityIds: ['500'] })],
    included: [activity({ id: '500' })]
  })

  await page.goto('/?date=2026-12-10')
  const tips = page.getByRole('complementary', { name: 'Tips' })
  await next(tips)
  await expect(page.locator('.activity-card')).toBeVisible()
  await tips.getByRole('button', { name: 'Show on page' }).click()

  await expectPointingAt(page, 'suggestion-cards')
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
})
