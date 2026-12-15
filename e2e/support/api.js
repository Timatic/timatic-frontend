import { test as base, expect } from '@playwright/test'

const API_ORIGIN = 'https://api.localhost'

const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*'
}

const APP_DATA = {
  'GET /me': {
    data: { id: '1', type: 'users', attributes: { givenName: 'Robin', familyName: 'Tester' }, relationships: { team: { data: null } } },
    included: [
      { id: 'entries.update_in_past_until', type: 'permissions', attributes: { values: { lockedAt: '2026-11-01' } } }
    ]
  },
  'GET /customers': {
    data: [{ id: '7', type: 'customers', attributes: { name: 'Acme', color: '#3366cc' }, relationships: {} }],
    links: { next: null },
    meta: { currentPage: 1 }
  },
  'GET /budgets': { data: [], included: [], meta: { lastPage: 1 } },
  'GET /budget-types': { data: [] },
  'GET /teams': { data: [] },
  'GET /users': { data: [] },
  'GET /settings': { data: { id: 'settings', type: 'settings', attributes: { defaultHourlyRate: null, descriptionIsOptionalWithTicket: false } } },
  'GET /daily-progress': { data: [] },
  'GET /suggestion-integrations': { data: [] },
  'GET /entries': { data: [], included: [] },
  'GET /entry-suggestions': { data: [], included: [] }
}

class MockedApi {
  unmockedCalls = []
  calls = []
  responses = { ...APP_DATA }

  constructor (page) {
    this.page = page
  }

  async start () {
    await this.page.addInitScript(() => window.localStorage.setItem('timatic.token', 'e2e-token'))

    await this.page.route(API_ORIGIN + '/**', async (route) => {
      const request = route.request()

      if (request.method() === 'OPTIONS') {
        return route.fulfill({ status: 204, headers: CORS_HEADERS })
      }

      const url = new URL(request.url())
      const call = request.method() + ' ' + url.pathname
      const response = this.responses[call]

      if (response === undefined) {
        this.unmockedCalls.push(call)
        return route.abort()
      }

      this.calls.push({ call, query: decodeURIComponent(url.search), body: request.postDataJSON(), headers: request.headers() })

      const body = typeof response === 'function' ? await response(request) : response

      await route.fulfill({
        status: 200,
        headers: CORS_HEADERS,
        contentType: 'application/vnd.api+json',
        body: JSON.stringify(body)
      })
    })
  }

  respond (call, response) {
    this.responses[call] = response
  }

  callsTo (call) {
    return this.calls.filter(made => made.call === call)
  }
}

export const test = base.extend({
  api: async ({ page }, use) => {
    const api = new MockedApi(page)
    await api.start()

    await use(api)

    await page.unrouteAll({ behavior: 'ignoreErrors' })
    expect(api.unmockedCalls, 'the app called the api without a mocked response').toEqual([])
  }
})

export { expect }
