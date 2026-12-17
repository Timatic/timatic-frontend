import { test, expect } from './support/api'

test('marks the months that can still change as preliminary, by the number of days in the settings', async ({ page, api }) => {
  await page.clock.setFixedTime(new Date('2026-11-20T12:00:00+01:00'))
  api.respond('GET /settings', { data: { id: 'settings', type: 'settings', attributes: { entriesLockedAfterDays: 60 } } })
  api.respond('GET /export-formats', { data: [] })

  await page.goto('/budgets')
  await page.getByRole('button', { name: 'Export' }).click()
  await page.getByRole('combobox', { name: 'Search for option' }).click()

  await expect(page.getByRole('option').filter({ hasText: 'preliminary' })).toHaveText([
    'November 2026 (preliminary)',
    'October 2026 (preliminary)',
    'September 2026 (preliminary)'
  ])
})
