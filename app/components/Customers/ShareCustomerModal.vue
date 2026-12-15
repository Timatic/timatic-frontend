<template>
  <base-modal
    :title="$t('shareLink.title')"
    width="w-1/3"
    :api-error="apiError"
    :cancel-label="url ? $t('shareLink.close') : null"
    @close-modal="closeModal"
    @submit-modal="createLink"
  >
    <template #content>
      <div v-if="url" class="w-full">
        <p class="pb-3">
          {{ $t('shareLink.copyNow') }}
        </p>
        <div class="flex">
          <input :value="url" readonly class="flex-1 border border-input-border rounded px-2 mr-2">
          <button class="border border-input-border py-2 px-5 rounded text-action-button" @click.prevent="copyLink">
            {{ $t('shareLink.copy') }}
          </button>
        </div>
      </div>
      <div v-else>
        <p class="pb-3">
          {{ customer.isShared ? $t('shareLink.regenerateWarning') : $t('shareLink.explanation') }}
        </p>
        <p v-if="visibleBudgets.length === 0">
          {{ $t('shareLink.noVisibleBudgets') }}
        </p>
        <template v-else>
          <p>{{ $t('shareLink.visibleBudgets') }}</p>
          <ul class="list-disc pl-5">
            <li v-for="budget in visibleBudgets" :key="budget.id">
              {{ budget.title }}
            </li>
          </ul>
        </template>
      </div>
    </template>
    <template #footer-left>
      <button v-if="customer.isShared && !url" type="button" @click="revokeLink">
        {{ $t('shareLink.revoke') }}
      </button>
    </template>
    <template #submit-button>
      <button
        v-if="!url"
        class="bg-action-button py-2 px-10 rounded text-white font-normal h-12"
        type="submit"
      >
        {{ customer.isShared ? $t('shareLink.regenerate') : $t('shareLink.generate') }}
      </button>
    </template>
  </base-modal>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from 'vue-toast-notification'
import BaseModal from '../BaseModal.vue'
import { useCustomersStore } from '~/stores/customers'

const props = defineProps({
  customer: {
    required: true,
    type: Object
  },
  visibleBudgets: {
    required: true,
    type: Array
  }
})

const emit = defineEmits(['closeModal'])

const { t } = useI18n()
const toast = useToast()
const customersStore = useCustomersStore()

const url = ref(null)
const apiError = ref(null)

function closeModal () {
  emit('closeModal', true)
}

function createLink () {
  // Enter in the url field submits the form again and would replace the link just copied.
  if (url.value) {
    return
  }

  customersStore.createShareLink(props.customer.id)
    .then((shareUrl) => {
      apiError.value = null
      url.value = shareUrl
    })
    .catch((error) => { apiError.value = error })
}

function copyLink () {
  navigator.clipboard.writeText(url.value)
    .then(() => toast.success(t('shareLink.copied')))
    .catch(() => toast.error(t('shareLink.copyFailed')))
}

function revokeLink () {
  if (!confirm(t('shareLink.revokeConfirm'))) {
    return
  }

  customersStore.revokeShareLink(props.customer.id)
    .then(() => {
      apiError.value = null
      toast.success(t('shareLink.revoked'))
      closeModal()
    })
    .catch((error) => { apiError.value = error })
}
</script>
