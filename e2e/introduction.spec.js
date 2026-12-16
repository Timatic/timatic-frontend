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

function tipsPanel (page) {
  return page.getByRole('complementary', { name: 'Tips' })
}

async function next (page, times = 1) {
  for (let tip = 0; tip < times; tip++) {
    await tipsPanel(page).getByRole('button', { name: 'Next' }).click()
  }
}

async function openFromAppBar (page, name) {
  await page.getByText(name, { exact: true }).first().click()
}

async function showTipsFromUserMenu (page) {
  await page.getByText('Robin Tester').click()
  await page.getByRole('button', { name: 'Show tips' }).click()
}

async function expectPointingAt (page, selector) {
  await expect(async () => {
    const panel = await tipsPanel(page).boundingBox()
    const arrow = await page.locator('.introduction-arrow').boundingBox()
    const element = await page.locator(selector).first().boundingBox()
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
  const panel = await tipsPanel(page).boundingBox()
  const viewport = page.viewportSize()
  expect(viewport.width - (panel.x + panel.width)).toBeLessThan(30)
  expect(viewport.height - (panel.y + panel.height)).toBeLessThan(30)
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-10T15:00:00+01:00'))
})

test('shows the tips of each page once, and points at one only when asked', async ({ page, api }) => {
  api.respond('GET /settings', settings({ opensIntroduction: true }))
  api.respond('GET /me', signedInWith([]))

  await page.goto('/?date=2026-12-10')
  const tips = tipsPanel(page)
  await expect(tips).toContainText('Welcome to Timatic')
  await expect(tips).toContainText('1 of 6')
  await expect(tips.getByRole('button', { name: 'Show on page' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Admin' })).toHaveCount(0)

  await next(page)
  await expect(tips).toContainText('Suggested activities')
  await expectInItsCorner(page)
  await tips.getByRole('button', { name: 'Show on page' }).click()
  await expectPointingAt(page, '[data-intro="suggestions"]')
  await expect(tips.getByRole('button', { name: 'Show on page' })).toHaveCount(0)

  await next(page)
  await expect(tips).toContainText('Manage sources shows')
  await expectPointingAt(page, '[data-intro="sources"]')
  await tips.getByRole('button', { name: 'Previous' }).click()
  await expect(tips).toContainText('2 of 6')
  await expect(tips).toContainText('Suggested activities')

  await tips.getByRole('button', { name: 'Close the tips' }).click()
  await expect(tips).toBeHidden()

  await openFromAppBar(page, 'Budgets')
  await expect(tips).toContainText('Account managers can create budgets on this page. You can view all existing budgets')
  await expect(tips).toContainText('1 of 1')
  await expectInItsCorner(page)
  await tips.getByRole('button', { name: 'Show on page' }).click()
  await expectPointingAt(page, '[data-intro="page-title"]')
  await tips.getByRole('button', { name: 'Done' }).click()
  await expect(tips).toBeHidden()

  await page.reload()
  await expect(page.getByText('Robin Tester')).toBeVisible()
  await expect(tips).toBeHidden()
  await openFromAppBar(page, 'Activity')
  await expect(page.locator('[data-intro="sources"]')).toBeVisible()
  await expect(tips).toBeHidden()
})

test('tells an admin what their role adds where they can do it', async ({ page, api }) => {
  api.respond('GET /settings', settings({ opensIntroduction: true }))
  api.respond('GET /me', signedInWith(ADMIN_PERMISSIONS))

  await page.goto('/?date=2026-12-10')
  const tips = tipsPanel(page)
  await expect(tips).toContainText('1 of 7')
  await expect(page.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin/users/')

  await next(page, 5)
  await expect(tips).toContainText('The cog opens Admin')
  await tips.getByRole('button', { name: 'Show on page' }).click()
  await expectPointingAt(page, '[data-intro="nav-admin"]')
  await next(page)
  await expect(tips).toContainText('Tips on other pages')
  await expectPointingAt(page, '[data-intro="user-menu"]')

  await openFromAppBar(page, 'Budgets')
  await expect(tips).toContainText('You can create a budget on this page with Create')
  await expect(tips).not.toContainText('Account managers')
  await expectInItsCorner(page)
  await tips.getByRole('button', { name: 'Show on page' }).click()
  await expectPointingAt(page, '[data-intro="create-budget"]')
})

test('points at the suggestion cards in their column', async ({ page, api }) => {
  api.respond('GET /settings', settings({ opensIntroduction: true }))
  api.respond('GET /entry-suggestions', {
    data: [entrySuggestion({ id: '50', activityIds: ['500'] })],
    included: [activity({ id: '500' })]
  })

  await page.goto('/?date=2026-12-10')
  await next(page)
  await expect(page.locator('.activity-card')).toBeVisible()
  await tipsPanel(page).getByRole('button', { name: 'Show on page' }).click()

  await expectPointingAt(page, '.activity-card')
})

test('stays minimized after a reload, and shows the tips of a page again from the user menu', async ({ page, api }) => {
  api.respond('GET /settings', settings({ opensIntroduction: true }))

  await page.goto('/?date=2026-12-10')
  const tips = tipsPanel(page)
  await next(page)
  await tips.getByRole('button', { name: 'Minimize the tips' }).click()
  await expect(tips).toBeHidden()

  await page.reload()
  await page.getByRole('button', { name: 'Show the tips again' }).click()
  await expect(tips).toContainText('Suggested activities')

  await tips.getByRole('button', { name: 'Close the tips' }).click()
  await expect(tips).toBeHidden()
  await showTipsFromUserMenu(page)
  await expect(tips).toContainText('Welcome to Timatic')
})

test('shows tips only on request where the installation does not open them', async ({ page, api }) => {
  await page.goto('/?date=2026-12-10')
  await expect.poll(() => api.callsTo('GET /settings').length).toBe(1)
  await expect(page.getByText('Robin Tester')).toBeVisible()
  const tips = tipsPanel(page)
  await expect(tips).toBeHidden()

  await showTipsFromUserMenu(page)
  await expect(tips).toContainText('Welcome to Timatic')

  await openFromAppBar(page, 'Budgets')
  await expect(page.locator('[data-intro="page-title"]')).toBeVisible()
  await expect(tips).toBeHidden()
})
