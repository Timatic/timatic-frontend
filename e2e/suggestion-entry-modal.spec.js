import { test, expect } from './support/api'
import { entrySuggestion, suggestionBlock, ticket } from './support/factories'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-10T15:00:00+01:00'))
})

test('shows the title and link of the ticket while the ticket system has not answered yet', async ({ page, api }) => {
  api.respond('GET /entry-suggestions', {
    data: [entrySuggestion({ id: '50', attributes: { ticketNumber: 'TIC-9' }, suggestionBlockIds: ['500'], ticketId: '10042' })],
    included: [
      suggestionBlock({ id: '500' }),
      ticket({ id: '10042', attributes: { number: 'TIC-9', title: 'Login fails on Safari', url: 'https://tickets.example/TIC-9' } })
    ]
  })
  api.respond('GET /tickets', () => new Promise(() => {}))
  api.respond('GET /tickets/10042/timeline', { data: [] })

  await page.goto('/?date=2026-12-10')
  const card = page.locator('.activity-card', { hasText: 'TIC-9' })
  await expect(card).toContainText('Worked on the login page')
  await expect(card).not.toContainText('Login fails on Safari')
  await card.locator('.w-8.h-8 > div').click()

  await expect(page.locator('#ticketInput .vs__selected')).toHaveText('TIC-9 Login fails on Safari')
  await expect(page.locator('.modal a[href="https://tickets.example/TIC-9"]')).toBeVisible()
  expect(api.callsTo('GET /entry-suggestions')[0].query).toContain('include=suggestionBlocks.events.source,suggestionBlocks.events.eventType,ticket')
})

test('waits for the ticket lookup before saving a suggestion that only knows its ticket number', async ({ page, api }) => {
  const ticketLookup = Promise.withResolvers()
  api.respond('GET /entry-suggestions', {
    data: [entrySuggestion({ id: '50', attributes: { ticketNumber: 'TIC-9' }, suggestionBlockIds: ['500'] })],
    included: [suggestionBlock({ id: '500', attributes: { title: 'Worked on the login page', isInternal: true } })]
  })
  api.respond('GET /tickets', async (request) => {
    if (!new URL(request.url()).searchParams.has('filter[search]')) {
      return { data: [] }
    }
    await ticketLookup.promise
    return { data: [ticket({ id: '10042', attributes: { number: 'TIC-9', title: 'Login fails on Safari' } })] }
  })
  api.respond('GET /tickets/10042/timeline', { data: [] })
  api.respond('POST /entries', { data: { id: '900', type: 'entries', attributes: {} } })

  await page.goto('/?date=2026-12-10')
  await page.locator('.activity-card', { hasText: 'Worked on the login page' }).locator('.w-8.h-8 > div').click()
  await page.locator('form').getByRole('button', { name: 'Add activity' }).click()
  ticketLookup.resolve()

  await expect(page.locator('#ticketInput')).toBeHidden()
  expect(api.callsTo('POST /entries')).toHaveLength(1)
  expect(api.callsTo('POST /entries')[0].body.data.attributes).toMatchObject({
    entrySuggestionId: '50',
    ticketId: '10042',
    ticketNumber: 'TIC-9',
    ticketTitle: 'Login fails on Safari'
  })
})

test('does not give a suggestion the ticket of another suggestion', async ({ page, api }) => {
  api.respond('GET /entry-suggestions', {
    data: [
      entrySuggestion({ id: '50', attributes: { ticketNumber: 'TIC-9' }, suggestionBlockIds: ['500'], ticketId: '10042' }),
      entrySuggestion({ id: '51', attributes: { ticketNumber: 'TIC-12' }, suggestionBlockIds: ['501'] })
    ],
    included: [
      suggestionBlock({ id: '500' }),
      suggestionBlock({ id: '501', attributes: { title: 'Reviewed the invoices', startedAt: '2026-12-10T10:00:00+01:00', endedAt: '2026-12-10T10:30:00+01:00' } }),
      ticket({ id: '10042', attributes: { number: 'TIC-9', title: 'Login fails on Safari' } })
    ]
  })
  api.respond('GET /tickets', { data: [] })

  await page.goto('/?date=2026-12-10')
  const card = page.locator('.activity-card', { hasText: 'TIC-12' })
  await expect(card).toContainText('Reviewed the invoices')
  await card.locator('.w-8.h-8 > div').click()

  await expect(page.locator('#ticketInput .vs__selected')).toHaveText('TIC-12')
})
