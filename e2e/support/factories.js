export function currentUser ({ permissions = [] } = {}) {
  return {
    data: { id: '1', type: 'users', attributes: { givenName: 'Robin', familyName: 'Tester' }, relationships: { team: { data: null } } },
    included: [
      { id: 'entries.update_in_past_until', type: 'permissions', attributes: { values: { lockedAt: '2026-11-01' } } },
      ...permissions.map(id => ({ id, type: 'permissions', attributes: {} }))
    ]
  }
}

export function entrySuggestion ({ id, attributes = {}, activityIds, ticketId = null }) {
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
      activities: { data: activityIds.map(activityId => ({ id: activityId, type: 'activities' })) },
      ticket: { data: ticketId ? { id: ticketId, type: 'tickets' } : null }
    }
  }
}

export function activity ({ id, attributes = {}, eventIds = [] }) {
  return {
    id,
    type: 'activities',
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
    relationships: { events: { data: eventIds.map(eventId => ({ id: eventId, type: 'events' })) } }
  }
}

export function event ({ id, attributes = {} }) {
  return {
    id,
    type: 'events',
    attributes: {
      sourceId: 'github',
      eventTypeId: 'commit_created',
      title: 'Worked on the login page',
      startedAt: null,
      endedAt: '2026-12-10T09:30:00+01:00',
      metaData: null,
      ...attributes
    }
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

export function budgetType ({ id, attributes = {} }) {
  return {
    id,
    type: 'budgetTypes',
    attributes: {
      title: 'Project',
      isArchived: false,
      renewalFrequencies: [],
      hasChangeTicket: false,
      hasSupervisor: false,
      hasContractId: false,
      hasTotalPrice: true,
      ticketIsRequired: false,
      unusedHoursExpire: false,
      financialSettingsLocked: false,
      ...attributes
    }
  }
}
