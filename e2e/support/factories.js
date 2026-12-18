export function currentUser ({ permissions = [] } = {}) {
  return {
    data: { id: '1', type: 'users', attributes: { givenName: 'Robin', familyName: 'Tester' }, relationships: { team: { data: null } } },
    included: [
      { id: 'entries.update_in_past_until', type: 'permissions', attributes: { values: { lockedAt: '2026-11-01' } } },
      ...permissions.map(id => ({ id, type: 'permissions', attributes: {} }))
    ]
  }
}

export function entrySuggestion ({ id, attributes = {}, suggestionBlockIds, ticketId = null }) {
  return {
    id,
    type: 'entrySuggestions',
    attributes: {
      ticketId: null,
      ticketNumber: null,
      ticketType: null,
      customerId: '7',
      userId: '1',
      date: '2026-12-10',
      budgetId: null,
      minutesSpent: 30,
      ...attributes
    },
    relationships: {
      suggestionBlocks: { data: suggestionBlockIds.map(suggestionBlockId => ({ id: suggestionBlockId, type: 'suggestionBlocks' })) },
      ticket: { data: ticketId ? { id: ticketId, type: 'tickets' } : null }
    }
  }
}

export function suggestionBlock ({ id, attributes = {} }) {
  return {
    id,
    type: 'suggestionBlocks',
    attributes: {
      sourceId: 'claude_code',
      customerId: '7',
      ticketId: null,
      startedAt: '2026-12-10T09:00:00+01:00',
      endedAt: '2026-12-10T09:30:00+01:00',
      title: 'Worked on the login page',
      description: 'Worked on the login page',
      isInternal: true,
      ...attributes
    },
    relationships: { events: { data: [] } }
  }
}

export function ticket ({ id, attributes = {} }) {
  return {
    id,
    type: 'tickets',
    attributes: {
      number: 'TIC-9',
      title: 'Login fails on Safari',
      createdAt: '2026-09-01T10:00:00.000000Z',
      closedAt: null,
      url: 'https://tickets.example/TIC-9',
      customerId: null,
      budgetId: null,
      ...attributes
    }
  }
}
