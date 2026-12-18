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
        include: 'suggestionBlocks.events.source,suggestionBlocks.events.eventType,ticket'
      }
    })

    const rawSuggestionBlocks = collect(response.included).where('type', 'suggestionBlocks')
    const rawEvents = collect(response.included).where('type', 'events')
    const rawEventTypes = collect(response.included).where('type', 'eventTypes')
    const rawSources = collect(response.included).where('type', 'sources')
    const rawTickets = collect(response.included).where('type', 'tickets')
    const suggestionBlocks = getTransformedSuggestionBlocks(rawSuggestionBlocks, rawEvents, rawEventTypes, rawSources)

    const newSuggestions = collect(response.data).transform((suggestion) => {
      const suggestionBlockIds = collect(suggestion.relationships.suggestionBlocks.data).pluck('id')
      const ticketId = suggestion.relationships.ticket?.data?.id
      const ticket = ticketId ? rawTickets.firstWhere('id', ticketId) : null
      return {
        id: suggestion.id,
        ...suggestion.attributes,
        date: suggestion.attributes.date,
        ticket: ticket ? { id: ticket.id, ...ticket.attributes } : null,
        suggestionBlocks: suggestionBlocks.whereIn('id', suggestionBlockIds.all())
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

function getTransformedSuggestionBlocks (rawSuggestionBlocks, rawEvents, rawEventTypes, rawSources) {
  return rawSuggestionBlocks.transform((suggestionBlock) => {
    const eventIds = collect(suggestionBlock.relationships.events.data).pluck('id')
    const events = rawEvents.whereIn('id', eventIds.all()).transform((event) => ({
      ...event.attributes,
      iconUrl: rawSources.firstWhere('id', event.attributes.sourceId)?.attributes.iconUrl
    }))
    const eventTypeIds = events.sortBy('startedAt').pluck('eventTypeId').unique()

    return {
      id: suggestionBlock.id,
      ...suggestionBlock.attributes,
      startedAt: moment(suggestionBlock.attributes.startedAt),
      endedAt: moment(suggestionBlock.attributes.endedAt),
      eventTypeNames: eventTypeIds.map(id => rawEventTypes.firstWhere('id', id)?.attributes.name).filter().join(', '),
      isTicketTagged: eventTypeIds.contains('ticket_tagged'),
      repositories: events.map(event => event.metaData?.repository).filter().unique().all(),
      iconUrl: rawSources.firstWhere('id', suggestionBlock.attributes.sourceId)?.attributes.iconUrl,
      events
    }
  })
}
