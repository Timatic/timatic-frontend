import { test, expect } from './support/api'
import { entrySuggestion, suggestionBlock } from './support/factories'

test('shows a lock instead of the suggestions dot on the days before the locked date', async ({ page, api }) => {
  await page.clock.setFixedTime(new Date('2026-11-05T15:00:00+01:00'))
  api.respond('GET /entry-suggestions', {
    data: [
      entrySuggestion({ id: '50', attributes: { date: '2026-10-31' }, suggestionBlockIds: ['500'] }),
      entrySuggestion({ id: '51', attributes: { date: '2026-11-01' }, suggestionBlockIds: ['500'] })
    ],
    included: [suggestionBlock({ id: '500' })]
  })

  await page.goto('/?date=2026-11-01')

  const days = page.locator('.day-button')
  const lockedDays = days.filter({ has: page.getByRole('img', { name: 'This day is locked' }) })
  const daysWithDot = days.filter({ has: page.getByTitle('There are unused suggestions on this day') })
  await expect(lockedDays).toContainText(['26', '27', '28', '29', '30', '31'])
  await expect(lockedDays).toHaveCount(6)
  await expect(daysWithDot).toHaveCount(1)
  await expect(daysWithDot).toContainText('01')
})
