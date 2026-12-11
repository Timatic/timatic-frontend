import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import collect from 'collect.js'
import moment from 'moment'
import { getTimaticApi } from '~/utils/timaticApi'

export const useSuggestionsStore = defineStore('suggestions', () => {
  const suggestions = ref(collect())

  const collection = computed(() => suggestions.value)

  async function fetch (params) {
    const api = getTimaticApi()
    const response = await api.$get('entry-suggestions', {
      params: {
        page: { size: 1000 },
        filter: params,
        include: 'activities.events.source,activities.events.eventType,ticket'
      }
    })

    const rawActivities = collect(response.included).where('type', 'activities')
    const rawEvents = collect(response.included).where('type', 'events')
    const rawEventTypes = collect(response.included).where('type', 'eventTypes')
    const rawSources = collect(response.included).where('type', 'sources')
    const rawTickets = collect(response.included).where('type', 'tickets')
    const activities = getTransformedActivities(rawActivities, rawEvents, rawEventTypes, rawSources)

    const newSuggestions = collect(response.data).transform((suggestion) => {
      const activityIds = collect(suggestion.relationships.activities.data).pluck('id')
      const ticketId = suggestion.relationships.ticket?.data?.id
      const ticket = ticketId ? rawTickets.firstWhere('id', ticketId) : null
      return {
        id: suggestion.id,
        ...suggestion.attributes,
        date: suggestion.attributes.date,
        ticket: ticket ? { id: ticket.id, ...ticket.attributes } : null,
        activities: activities.whereIn('id', activityIds.all())
      }
    })

    // A rebuild on the server replaces suggestions, so the fetched range is replaced instead of merged
    suggestions.value = suggestions.value
      .reject(suggestion => suggestion.date >= params.date.gte && suggestion.date <= params.date.lte)
      .merge(newSuggestions.all())
  }

  // A booked suggestion stays on the server, where its entry hides it from the list
  function hide (suggestionId) {
    suggestions.value = suggestions.value.reject(suggestion => suggestion.id === suggestionId)
  }

  async function deleteSuggestion (params) {
    hide(params.suggestionId)
    const api = getTimaticApi()
    await api.$delete('entry-suggestions/' + params.suggestionId).catch((error) => {
      // A rebuild may already have removed it, which is the outcome we want
      if (error.response?.status !== 404) {
        throw error
      }
    })
  }

  return { suggestions, collection, fetch, hide, deleteSuggestion }
})

function getTransformedActivities (rawActivities, rawEvents, rawEventTypes, rawSources) {
  return rawActivities.transform((activity) => {
    const eventIds = collect(activity.relationships.events.data).pluck('id')
    const events = rawEvents.whereIn('id', eventIds.all()).transform((event) => ({
      ...event.attributes,
      iconUrl: rawSources.firstWhere('id', event.attributes.sourceId)?.attributes.iconUrl
    }))
    const eventTypeIds = events.sortBy('startedAt').pluck('eventTypeId').unique()

    return {
      id: activity.id,
      ...activity.attributes,
      startedAt: moment(activity.attributes.startedAt),
      endedAt: moment(activity.attributes.endedAt),
      eventTypeNames: eventTypeIds.map(id => rawEventTypes.firstWhere('id', id)?.attributes.name).filter().join(', '),
      isTicketTagged: eventTypeIds.contains('ticket_tagged'),
      repositories: events.map(event => event.metaData?.repository).filter().unique().all(),
      iconUrl: rawSources.firstWhere('id', activity.attributes.sourceId)?.attributes.iconUrl,
      events
    }
  })
}
