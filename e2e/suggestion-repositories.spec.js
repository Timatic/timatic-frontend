import { test, expect } from './support/api'
import { entrySuggestion, activity, event } from './support/factories'

test('links the repositories of a suggestion that have a web address', async ({ page, api }) => {
  await page.clock.setFixedTime(new Date('2026-12-10T15:00:00+01:00'))
  api.respond('GET /entry-suggestions', {
    data: [entrySuggestion({ id: '50', activityIds: ['500', '501'] })],
    included: [
      activity({ id: '500', eventIds: ['1', '2', '3'] }),
      activity({ id: '501', eventIds: ['4'], attributes: { startedAt: '2026-12-10T10:00:00+01:00', endedAt: '2026-12-10T10:30:00+01:00' } }),
      event({ id: '1', attributes: { metaData: { repository: 'acme/shop' } } }),
      event({ id: '2', attributes: { metaData: { repository: 'acme/shop', repositoryUrl: 'https://github.com/acme/shop', host: 'github.com' } } }),
      event({ id: '3', attributes: { metaData: { repository: 'acme/api', repositoryUrl: 'javascript:alert(1)' } } }),
      event({ id: '4', attributes: { metaData: { repository: 'acme/docs', repositoryUrl: 'https://bitbucket.org/acme/docs' } } })
    ]
  })

  await page.goto('/?date=2026-12-10')
  const card = page.locator('.activity-card')
  await expect(card).toContainText('acme/shop, acme/api +1 more')
  await expect(card.getByRole('link')).toHaveCount(1)
  await expect(card.getByRole('link', { name: 'acme/shop' })).toHaveAttribute('href', 'https://github.com/acme/shop')

  await card.locator('.select-none').click()
  await expect(page.getByRole('link', { name: 'acme/docs' })).toHaveAttribute('href', 'https://bitbucket.org/acme/docs')
})
