import { test, expect } from './support/api'
import { currentUser } from './support/factories'

const settings = hasCapacityPlanning => ({ data: { id: 'settings', type: 'settings', attributes: { hasCapacityPlanning } } })
const meta = { currentPage: 1, lastPage: 1 }

const PLAN = {
  userId: '1', customerId: '7', budgetId: null, startsOn: '2027-03-08', endsOn: '2027-03-12', minutesPerDay: 480
}

const period = ([startDate, endDate, initialMinutes, spentMinutes, balanceMinutes]) => ({
  id: startDate, type: 'periods', attributes: { startDate, endDate, initialMinutes, spentMinutes, remainingMinutes: initialMinutes - spentMinutes, balanceMinutes }
})

test.beforeEach(async ({ page, api }) => {
  await page.clock.install({ time: '2027-03-09T10:00:00+01:00' })

  api.respond('GET /me', currentUser({ permissions: ['plans.read', 'plans.update'] }))
  api.respond('GET /settings', settings(true))
  api.respond('GET /users', {
    data: [{ id: '1', type: 'users', attributes: { givenName: 'Robin', familyName: 'Tester' }, relationships: { team: { data: null } } }]
  })
  api.respond('GET /employment-hours', {
    data: [{ id: '1', type: 'employmentHours', attributes: { userId: '1', effectiveFrom: '2026-01-01', minutesPerWeekday: [480, 480, 0, 480, 240, 0, 0] } }],
    meta
  })
  api.respond('GET /plans', { data: [{ id: '5', type: 'plans', attributes: PLAN }], meta })
  api.respond('PATCH /plans/5', request => ({ data: { id: '5', type: 'plans', attributes: request.postDataJSON().data.attributes } }))
  api.respond('POST /plans', request => ({ data: { id: '6', type: 'plans', attributes: request.postDataJSON().data.attributes } }))
})

async function drag (page, locator, date, { copy = false } = {}) {
  const block = await locator.boundingBox()
  const target = await page.locator(`[data-test=lane] [data-date="${date}"]`).first().boundingBox()

  await page.mouse.move(block.x + block.width / 2, block.y + 10)
  await page.mouse.down()
  if (copy) await page.keyboard.down('Shift')
  await page.mouse.move(target.x + target.width / 2, block.y + 12, { steps: 5 })
  await page.mouse.up()
  if (copy) await page.keyboard.up('Shift')
}

test('hides the planning while the feature is off', async ({ page, api }) => {
  api.respond('GET /settings', settings(false))

  await page.goto('/planning/')

  await expect(page).toHaveURL('/')
  await expect(page.getByText('Activity', { exact: true }).first()).toBeVisible()
  await expect(page.getByText('Planning', { exact: true })).toBeHidden()
})

test('shows the hours an employee has left on the days they work', async ({ page }) => {
  await page.goto('/planning/')

  const day = date => page.locator(`[data-test=employee] [data-date="${date}"]`)

  await expect(day('2027-03-08')).toHaveText('✓')
  await expect(day('2027-03-10')).toHaveClass(/off/)
  await expect(day('2027-03-12')).toHaveText('✓')
  await expect(day('2027-03-19')).toContainText('4h')
})

test('moves a plan over a weekend without losing working days', async ({ page, api }) => {
  await page.goto('/planning/')
  await page.getByRole('button', { name: /Robin Tester/ }).click()

  await drag(page, page.getByTestId('plan').first(), '2027-03-11')

  await expect.poll(() => api.callsTo('PATCH /plans/5').at(-1)?.body.data.attributes)
    .toMatchObject({ startsOn: '2027-03-11', endsOn: '2027-03-16' })
})

test('copies a plan with the modifier key and extends one by its edge', async ({ page, api }) => {
  await page.goto('/planning/')
  await page.getByRole('button', { name: /Robin Tester/ }).click()

  await drag(page, page.getByTestId('plan').first(), '2027-03-22', { copy: true })
  await expect.poll(() => api.callsTo('POST /plans').at(-1)?.body.data.attributes)
    .toMatchObject({ startsOn: '2027-03-22', endsOn: '2027-03-26' })

  await drag(page, page.getByTestId('resize').first(), '2027-03-15')
  await expect.poll(() => api.callsTo('PATCH /plans/5').at(-1)?.body.data.attributes)
    .toMatchObject({ startsOn: '2027-03-08', endsOn: '2027-03-15' })
})

test('plans an employee by clicking a day', async ({ page, api }) => {
  api.respond('GET /customers', {
    data: [{ id: '7', type: 'customers', attributes: { name: 'Own company', isOwnOrganization: true }, relationships: {} }],
    links: { next: null },
    meta
  })

  api.respond('GET /plans', { data: [{ id: '5', type: 'plans', attributes: { ...PLAN, minutesPerDay: 360, description: 'Support' } }], meta })

  await page.goto('/planning/')
  await page.locator('[data-test=employee] [data-date="2027-03-11"]').click()

  await expect(page.getByLabel('From')).toHaveValue('11-03-2027')
  await expect(page.getByLabel('Hours a day')).toHaveValue('2')
  await page.getByRole('button', { name: 'Cancel' }).click()

  await expect(page.getByTestId('lane')).toContainText('Support')
  await page.locator('[data-test=lane] [data-date="2027-03-18"]').click()
  await expect(page.getByLabel('Description')).toHaveValue('Support')
  await page.getByLabel('From').click()
  await page.locator('.mx-datepicker-popup [title="2027-03-22"]').click()
  await expect(page.getByLabel('Until and including')).toHaveValue('22-03-2027')
  await page.getByRole('button', { name: 'Save', exact: true }).click()

  await expect.poll(() => api.callsTo('POST /plans').at(-1)?.body.data.attributes)
    .toMatchObject({ userId: '1', customerId: '7', budgetId: null, startsOn: '2027-03-22', endsOn: '2027-03-22', minutesPerDay: 480, description: 'Support' })
})

test('shows the expected balance of a budget', async ({ page, api }) => {
  const budget = (id, title, renewalFrequency, initialMinutes) => ({
    id, type: 'budgets', attributes: { title, renewalFrequency, initialMinutes, budgetTypeId: 'support', isArchived: false }, relationships: { customer: { data: { id: '7', type: 'customers' } } }
  })
  api.respond('GET /budget-types', { data: [{ id: 'support', type: 'budgetTypes', attributes: { unusedHoursExpire: false, renewalFrequencies: ['monthly', 'yearly'] } }] })
  api.respond('GET /budgets', { data: [budget('3', 'Platform support', 'monthly', 4800), budget('4', 'Advice', 'yearly', 6000)], included: [], meta })
  api.respond('GET /budget-planning-months', {
    data: [['3', 1, 0, null], ['3', 2, 0, null], ['3', 3, 3600, '2027-03-26'], ['4', 2, 0, null], ['4', 3, 600, '2027-03-25'], ['4', 4, 480, '2027-04-02']]
      .map(([budgetId, month, plannedMinutes, lastPlannedDate]) => ({
        id: budgetId + '-2027-' + month, type: 'budgetPlanningMonths', attributes: { budgetId, year: 2027, month, plannedMinutes, lastPlannedDate }
      }))
  })
  api.respond('GET /budgets/3/periods', {
    data: [
      ['2026-12-31T23:00:00Z', '2027-01-31T22:59:59Z', 4800, 4680, -600],
      ['2027-01-31T23:00:00Z', '2027-02-28T22:59:59Z', 4800, 4560, -360],
      ['2027-02-28T23:00:00Z', '2027-03-31T21:59:59Z', 4800, 1080, 3360]
    ].map(period)
  })
  api.respond('GET /budgets/4/periods', { data: [['2027-01-31T23:00:00Z', '2028-01-31T22:59:59Z', 6000, 1800, 4200]].map(period) })

  await page.goto('/planning/')
  await page.getByRole('tab', { name: 'Budgets' }).click()

  const monthly = page.getByTestId('budget').filter({ hasText: 'Platform support' })
  await expect(monthly).toContainText('12 over')
  await expect(monthly).toContainText('4h over')
  await expect(monthly).toContainText('planned until 26 Mar')

  await monthly.getByRole('button').click()
  await expect(page.getByTestId('budget-detail').last()).toContainText('12 over10 over6 over4 over')

  const yearly = page.getByTestId('budget').filter({ hasText: 'Advice' })
  await expect(yearly.getByTestId('booked-period')).toHaveText('30booked since 1 Feb 2027+ 10 planned in Mar')
  await expect(yearly).toContainText('52h left')
  expect(api.callsTo('GET /budgets/4/periods')[0].query).toBe('?until=2027-12-31')
})

test('adds a standard week to a user when the employment hours change', async ({ page, api }) => {
  api.respond('GET /me', currentUser({ permissions: ['users.update'] }))
  api.respond('GET /users', {
    data: [{ id: '1', type: 'users', attributes: { givenName: 'Robin', familyName: 'Tester', email: 'robin@example.com' }, relationships: { team: { data: null }, roles: { data: [] } } }],
    included: []
  })
  api.respond('PATCH /users/1', { data: {} })
  api.respond('PATCH /employment-hours/1', { data: {} })
  api.respond('POST /employment-hours', { data: { id: '2' } })

  await page.goto('/admin/users/')
  await expect(page.getByRole('link', { name: 'Users' })).toBeVisible()
  await page.getByText('robin@example.com').click()
  await expect(page.getByTestId('standard-week')).toHaveCount(1)
  await page.getByRole('button', { name: /Add a standard week/ }).click()
  await page.getByTestId('standard-week').first().getByLabel('Wed').fill('4')
  await page.getByRole('button', { name: 'Submit' }).click()

  await expect.poll(() => api.callsTo('POST /employment-hours').at(-1)?.body.data.attributes)
    .toEqual({ userId: '1', effectiveFrom: '2027-03-09', minutesPerWeekday: [480, 480, 240, 480, 240, 0, 0] })
})
