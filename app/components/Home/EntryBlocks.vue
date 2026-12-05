<template>
  <div v-if="blocks.length === 0" class="h-full flex flex-col items-center justify-center text-center font-bold text-bar-icon">
    <empty-timesheet-icon class="mb-6" />
    <p>{{ $t('noEntriesYet') }}</p>
    <p>{{ $t('noEntriesYetHint') }}</p>
  </div>
  <div v-else class="flex flex-col gap-2">
    <template v-for="block in blocks" :key="block.entries[0].id">
      <div
        v-if="block.isShort"
        class="flex items-center h-10 bg-white rounded shadow-standard overflow-hidden cursor-pointer"
        @click="emit('open', block.entries[0])"
      >
        <div class="w-2 self-stretch" :class="'bg-' + block.customer.color" />
        <div class="w-16 px-3 text-sm text-filter-text">
          {{ block.duration }}
        </div>
        <customer-pill :name="block.customer.name" />
        <p class="flex-1 truncate px-4 text-sm">
          {{ block.title }}
        </p>
      </div>
      <div
        v-else
        class="flex bg-white rounded shadow-standard overflow-hidden cursor-pointer"
        @click="emit('open', block.entries[0])"
      >
        <div class="w-2" :class="'bg-' + block.customer.color" />
        <div class="w-16 px-3 flex items-center text-sm text-filter-text">
          {{ block.duration }}
        </div>
        <div class="flex-1 min-w-0 py-3 pr-4">
          <p class="text-lg font-medium text-page-title leading-6" style="word-break: break-word">
            {{ block.title }}
          </p>
          <customer-pill :name="block.customer.name" class="my-1" />
          <p v-if="block.ticketNumber" class="text-sm">
            {{ block.ticketNumber }}
          </p>
        </div>
        <ul v-if="block.ticketNumber" class="w-1/3 border-l border-light-gray py-3 px-4 text-sm">
          <li
            v-for="entry in block.entries"
            :key="entry.id"
            class="hover:underline"
            :title="entry.startedAt.format('HH:mm') + ' - ' + entry.endedAt.format('HH:mm')"
            @click.stop="emit('open', entry)"
          >
            {{ entry.description || entry.startedAt.format('HH:mm') + ' - ' + entry.endedAt.format('HH:mm') }}
          </li>
        </ul>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, h } from 'vue'
import { useCustomersStore } from '~/stores/customers'
import { timeFormat } from '~/utils/filters'
import ContactIcon from '~/assets/svg/contact.svg'
import EmptyTimesheetIcon from '~/assets/svg/empty-timesheet.svg'

const props = defineProps({
  entries: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['open'])

const customersStore = useCustomersStore()

const SHORT_ENTRY_MINUTES = 30

const CustomerPill = (pillProps) => h('div', { class: 'flex' }, [
  h('div', { class: 'rounded-full flex items-center px-2 py-1 bar-gradient max-w-48' }, [
    h(ContactIcon, { class: 'shrink-0' }),
    h('span', { class: 'text-page-title pl-2 truncate' }, pillProps.name)
  ])
])
CustomerPill.props = ['name']

const blocks = computed(() => props.entries
  .sortBy(entry => entry.startedAt.valueOf())
  .groupBy(entry => entry.ticketNumber || 'entry-' + entry.id)
  .values()
  .map((entries) => {
    const first = entries.first()
    const minutes = entries.sum('duration')

    return {
      entries: entries.all(),
      customer: customersStore.collection.first(customer => customer.id === first.customerId) || { name: 'loading...', color: 'grey' },
      title: first.ticketTitle || first.description,
      ticketNumber: first.ticketNumber,
      duration: timeFormat(minutes).replace(/:00$/, '') + 'h',
      // A grouped block keeps the regular layout so each of its entries stays clickable
      isShort: entries.count() === 1 && minutes <= SHORT_ENTRY_MINUTES
    }
  })
  // groupBy returns an object, which puts numeric ticket numbers first
  .sortBy(block => block.entries[0].startedAt.valueOf())
  .all()
)
</script>
