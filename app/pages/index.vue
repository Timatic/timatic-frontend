<template>
  <div ref="rootEl" class="font-body">
    <app-bar />
    <div class="bg-background">
      <div class="min-h-screen flex px-8 pt-8 text-page-title page-margins page-width h-activity-body overflow-hidden">
        <!-- Both columns are relative and equally tall, so empty states centred in them line up -->
        <div class="w-col-sm pt-4 relative">
          <div class="flex justify-start">
            <h3 class="text-2xl leading-6 pb-2 font-bold">
              {{ $t('suggestedActivities') }}
            </h3>
          </div>
          <div class="flex items-center justify-between mr-4">
            <p class="text-label mr-5">
              {{ activeIntegrationCount ? $t('trackingSources', { active: activeIntegrationCount, total: integrations.length }) : $t('noActiveSources') }}
            </p>
            <button
              class="border border-input-border py-2 px-5 rounded font-normal h-12 text-action-button whitespace-nowrap"
              @click="showModal.integrations = true"
            >
              {{ $t('manageSources') }}
            </button>
          </div>
          <div class="overflow-auto h-90 pr-4 pt-2">
            <transition-group name="suggestions" tag="div" class="relative">
              <div v-for="suggestion in visibleSuggestions" :key="suggestion.id" class="suggestions-item">
                <suggestion-card :suggestion="suggestion" @modal="showSuggestionModal" />
              </div>
            </transition-group>
          </div>
          <template v-if="dayIsLoaded && visibleSuggestions.isEmpty()">
            <empty-state v-if="suggestionsAreDone" :icon="SuggestionsDoneIcon" class="absolute inset-0 pr-4">
              <template v-if="displayDateIsToday">
                <p>{{ $t('suggestionsCaughtUp') }}</p>
                <p>{{ $t('suggestionsCaughtUpHint') }}</p>
              </template>
              <p v-else>
                {{ $t('suggestionsDone') }}
              </p>
            </empty-state>
            <empty-state v-else :icon="NoSuggestionsIcon" class="absolute inset-0 pr-4">
              <p>{{ $t('noSuggestionsYet') }}</p>
              <p>{{ $t('noSuggestionsYetHint') }}</p>
            </empty-state>
          </template>
        </div>
        <div class="w-col-lg pl-8 z-0 flex flex-col relative">
          <div class="flex pl-65 justify-between items-center mb-4">
            <div class="w-1/3">
              <h3 class="text-2xl leading-7 font-body font-bold text-page-title">
                {{ $t('timesheets') }}
              </h3>
              <p class="text-page-title text-sm text-label leading-4">
                {{ longDisplayDate }}
              </p>
            </div>
            <div class="w-2/3 px-2">
              <date-picker ref="datepicker" v-model="displayDate" />
            </div>
          </div>
          <div class="flex pl-65">
            <div class="w-2/3">
              <progressbar :entries="entriesForDisplayDate" />
            </div>
            <div class="w-1/3 pl-4">
              <button
                class="px-10 pt-3 rounded w-full flex justify-center text-center text-white font-medium h-12"
                :class="{'cursor-not-allowed bg-divider-gray': displayDateIsLocked, 'bg-action-button': !displayDateIsLocked}"
                @click="calendarEvent=null; showModal.create=!displayDateIsLocked"
              >
                {{ $t('addActivity') }}
                <PlusIcon class="plus w-6 h-6" />
              </button>
            </div>
          </div>
          <div class="flex justify-end gap-4 pt-4 text-sm">
            <button
              v-for="view in ['list', 'calendar']"
              :key="view"
              :class="entriesView === view ? 'font-bold text-page-title' : 'text-label'"
              @click="entriesView = view"
            >
              {{ $t(view + 'View') }}
            </button>
          </div>
          <div v-if="entriesView === 'list'" class="pt-2 pb-8 pl-65 flex-1 min-h-0 overflow-auto">
            <entry-blocks :entries="entriesForDisplayDate" @open="showUpdateEntryModal" />
          </div>
          <div v-else class="pt-2 h-81">
            <div id="calendar-container" class="h-full">
              <!-- vue-cal only loads its drag module on mount, so remount when the lock flips -->
              <vue-cal
                :key="calendarKey"
                active-view="day"
                :disable-views="['years', 'year', 'month', 'week']"
                hide-view-selector
                hide-title-bar
                :selected-date="displayDate.format('YYYY-MM-DD')"
                :events="calendarEvents"
                :editable-events="{ title: false, drag: !displayDateIsLocked, resize: !displayDateIsLocked, delete: false, create: !displayDateIsLocked }"
                :drag-to-create-threshold="15"
                :snap-to-time="15"
                :on-event-create="onCalendarEventCreate"
                :on-event-click="showUpdateEntryModal"
                :time-step="30"
                :time-cell-height="50"
                @event-drag-create="openEventCreateModalFromCalendar"
                @event-duration-change="updateEntryTimes($event.event)"
                @event-drop="updateEntryTimes($event.event)"
              />
            </div>
          </div>
          <empty-state
            v-if="entriesView === 'list' && dayIsLoaded && entriesForDisplayDate.isEmpty()"
            :icon="EmptyTimesheetIcon"
            class="absolute inset-y-0 right-0 left-8 pl-65"
          >
            <p>{{ $t('noEntriesYet') }}</p>
            <p>{{ $t('noEntriesYetHint') }}</p>
          </empty-state>
        </div>
      </div>
    </div>
    <create-modal
      v-if="showModal.create"
      ref="createEntryModal"
      :date="displayDate"
      :start="calendarEvent ? calendarEvent.start : null"
      :end="calendarEvent ? calendarEvent.end : null"
      @entry-saved="onEntrySaved($event);"
      @close-modal="showModal.create=false"
    />
    <suggestion-entry-modal
      v-if="showModal.suggestion"
      :suggestion="selectedSuggestion"
      @entry-saved="onEntrySaved($event)"
      @close-modal="showModal.suggestion=false"
    />
    <update-entry-modal
      v-if="showModal.update"
      :entry="selectedEntry"
      @close-modal="showModal.update=false"
    />
    <integrations-modal
      v-if="showModal.integrations"
      :integrations="integrations"
      @close-modal="showModal.integrations=false"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import moment from 'moment'
import { useRoute, useRouter } from 'vue-router'
import { useCustomersStore } from '~/stores/customers'
import { useSuggestionsStore } from '~/stores/suggestions'
import { useEntriesStore } from '~/stores/entries'
import { useUsersStore } from '~/stores/users'
import { getTimaticApi } from '~/utils/timaticApi'
import { useI18n } from 'vue-i18n'
import { useToast } from 'vue-toast-notification'
import PlusIcon from '~/assets/svg/plus.svg'
import EmptyTimesheetIcon from '~/assets/svg/empty-timesheet.svg'
import NoSuggestionsIcon from '~/assets/svg/no-suggestions.svg'
import SuggestionsDoneIcon from '~/assets/svg/suggestions-done.svg'

useHead({ title: 'Activity - Timatic' })

const route = useRoute()
const router = useRouter()

const customersStore = useCustomersStore()
const suggestionsStore = useSuggestionsStore()
const entriesStore = useEntriesStore()
const usersStore = useUsersStore()
const { t } = useI18n()
const toast = useToast()

const rootEl = ref(null)
const datepicker = ref(null)
const showModal = ref({ create: false, suggestion: false, update: false, integrations: false })
const reload = ref(0)
const selectedEntry = ref(null)
const selectedSuggestion = ref(null)
const calendarEventDeleteFunction = ref(null)
const calendarEvent = ref(null)
const integrations = ref([])
// The day whose entries and suggestions have arrived, so the empty states do not flash while loading
const loadedDate = ref(null)

const displayDate = ref(moment().startOf('day'))
const entriesView = ref(localStorage.getItem('entriesView') || 'list')
watch(entriesView, (view) => {
  localStorage.setItem('entriesView', view)
  scrollCalendarToWorkday()
})

// Initialise from query param (replaces created())
if (route.query.date) {
  displayDate.value = moment(route.query.date)
}

const longDisplayDate = computed(() => displayDate.value.format('dddd D MMMM'))
const shortDisplayDate = computed(() => displayDate.value.format('YYYY-MM-DD'))
// Today's work goes on, so new suggestions can still arrive
const displayDateIsToday = computed(() => displayDate.value.isSame(moment(), 'day'))

const entriesForDisplayDate = computed(() => {
  const startedAt = displayDate.value.clone().endOf('day')
  const endedAt = displayDate.value.clone().startOf('day')

  return entriesStore.collection.filter((entry) => {
    return entry.startedAt.isBefore(startedAt) && entry.endedAt.isAfter(endedAt)
  }).map((entry) => {
    entry.duration = entry.endedAt.diff(entry.startedAt, 'minutes')
    return entry
  })
})

const calendarEvents = computed(() => {
  return entriesForDisplayDate.value.map((entry) => {
    let customer = customersStore.collection.first(customer => customer.id === entry.customerId)
    if (!customer) { customer = { name: 'loading...', color: 'grey' } }
    const hasOvertime = Boolean(entry.personalOvertime || entry.customerOvertime)

    return {
      start: entry.startedAt.format('YYYY-MM-DD HH:mm'),
      end: entry.endedAt.format('YYYY-MM-DD HH:mm'),
      content: customer.name + ' - ' + (entry.ticketNumber ? [entry.ticketNumber, entry.ticketTitle].filter(Boolean).join(' ') : entry.description),
      class: 'bg-' + customer.color,
      id: entry.id,
      // Moving an entry with overtime needs a new overtime window, which only the modal asks for
      draggable: !hasOvertime,
      resizable: !hasOvertime
    }
  }).all()
})

const visibleSuggestions = computed(() => suggestionsStore.collection
  .where('date', shortDisplayDate.value)
  .sortBy(suggestion => suggestion.activities.first().startedAt)
)

const dayIsLoaded = computed(() => loadedDate.value === shortDisplayDate.value)

// Hours booked from the day's suggestions mean they were worked through rather than never collected
const suggestionsAreDone = computed(() => entriesForDisplayDate.value.contains(entry => entry.isBasedOnSuggestion))

const activeIntegrationCount = computed(() => integrations.value.filter(integration => integration.isActive).length)

const displayDateIsLocked = computed(() =>
  displayDate.value.isBefore(moment(usersStore.entryLockDate))
)

const calendarKey = computed(() => `${reload.value}-${displayDateIsLocked.value}`)

watch(calendarKey, () => {
  if (!calendarScrollElement()) { return }
  const scrollTop = calendarScrollElement().scrollTop
  nextTick(() => { calendarScrollElement().scrollTop = scrollTop })
})

watch(() => usersStore.getCurrentUser, () => loadEntriesAndSuggestions())

watch(displayDate, (newValue) => {
  loadEntriesAndSuggestions()
  router.replace({ path: '/', query: { date: newValue.format('YYYY-MM-DD') } })
})

onMounted(() => {
  loadEntriesAndSuggestions()

  getTimaticApi().$get('suggestion-integrations').then((response) => {
    integrations.value = response.data.map(integration => ({ id: integration.id, ...integration.attributes }))
  }).catch((err) => {
    console.error('Error loading integrations:', err)
  })

  scrollCalendarToWorkday()
})

function calendarScrollElement () {
  return rootEl.value.querySelector('#calendar-container .vuecal__body > div > div')
}

function scrollCalendarToWorkday () {
  nextTick(() => {
    if (calendarScrollElement()) { calendarScrollElement().scrollTop = 8 * 2 * 50 }
  })
}

function onCalendarEventCreate (event, deleteFunction) {
  calendarEventDeleteFunction.value = deleteFunction
  calendarEvent.value = event
  return event
}

function openEventCreateModalFromCalendar () {
  showModal.value.create = true
  calendarEventDeleteFunction.value()
}

async function updateEntryTimes (event) {
  try {
    await entriesStore.updateStartEnd(event)
  } catch (err) {
    console.error('Error updating entry times:', err)
    toast.error(t('entryTimesNotSaved'))
    // vue-cal keeps its own moved copy, so remount it to snap back to the stored times
    reload.value++
  }
}

function showSuggestionModal (activity) {
  if (displayDateIsLocked.value) return
  selectedSuggestion.value = (activity instanceof Event ? null : activity)
  showModal.value.suggestion = true
}

function showUpdateEntryModal (event) {
  selectedEntry.value = entriesForDisplayDate.value.firstWhere('id', event.id)
  showModal.value.update = true
}

function loadEntriesAndSuggestions () {
  if (usersStore.getCurrentUser.id) {
    const date = displayDate.value.clone().format('YYYY-MM-DD')
    Promise.all([
      entriesStore.fetch({ date: displayDate.value }),
      suggestionsStore.fetch({ date: { gte: date, lte: date } })
    ]).then(() => { loadedDate.value = date })
  }
}

function onEntrySaved (entry) {
  const [hour, minutes] = entry.timeStart.split(':')
  const nthChild = hour * 2 + (minutes > 30 ? 1 : 0)
  rootEl.value.querySelector(`.vuecal__time-cell:nth-child(${nthChild || 1})`)
    ?.scrollIntoView({ behavior: 'smooth', block: 'center' })

  datepicker.value.loadProgressAndSuggestions()
}
</script>

<style scoped>
.tooltip:focus {
  outline: none;
}

:deep(.vuecal__event--static) {
  opacity: 0.4;
}
:deep(.vuecal__event-content) {
  color: white;
  text-align: left;
  padding: 5px 0 0 10px;
}

:deep(.vuecal) {
  box-shadow: none;
}

:deep(.vuecal__cells.day-view) {
  background-color: white;
}

:deep(.vuecal__time-column .vuecal__time-cell-line:before) {
  left: 65px;
}
.pl-65 {
  padding-left:65px;
}

:deep(.vuecal__time-column .vuecal__time-cell) {
  text-align: left;
}

:deep(.vuecal__time-column) {
  width: 65px;
}

/* Animated suggestion list */
.suggestions-item {
  transition: all 1s;
  display: block;
}
.suggestions-enter-from, .suggestions-leave-to
{
  opacity: 0;
  transform: translateY(30px);
}
.suggestions-leave-active {
  position: absolute;
  left: 0;
  right: 0;
}

code {
  white-space: nowrap;
  background-color: rgba(255,255,255,0.15);
  padding: 2px 4px;
}
</style>
