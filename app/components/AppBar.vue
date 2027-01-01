<template>
  <div class="border-b border-input-border bg-white">
    <div class="flex items-center justify-between px-8 leading-11 text-page-title page-margins page-width">
      <div class="mr-3 text-2xl leading-8 font-bold">
        <img src="/logo.svg" alt="Logo" class="h-8">
      </div>
      <div class="w-3/4 flex text-sm leading-6 text-filter-text items-center justify-start ml-2">
        <div
          class="mx-2 cursor-pointer"
          :class="{ 'active-menu' : currentRoute('/') }"
          @click="link('/')"
        >
          {{ $t('activity') }}
        </div>
        <div
          v-if="settingsStore.settings.hasCapacityPlanning && usersStore.can('plans.read')"
          class="mx-2 cursor-pointer"
          :class="{ 'active-menu' : currentRoute('/planning/') }"
          @click="link('/planning/')"
        >
          {{ $t('planning.title') }}
        </div>
        <div
          class="mx-2 cursor-pointer"
          :class="{ 'active-menu' : (currentRoute('/budgets/') || currentRoute(`/budgets/${route.params.id}/`)) }"
          @click="link('/budgets/')"
        >
          {{ $t('budgets') }}
        </div>
        <div
          class="mx-2 cursor-pointer"
          :class="{ 'active-menu' : (currentRoute('/overtime/') || currentRoute(`/overtime/${route.params.id}/`)) }"
          @click="link(overtimeLink)"
        >
          {{ $t('overtime') }}
        </div>
        <div
          class="mx-2 cursor-pointer"
          :class="{ 'active-menu' : currentRoute('/team-statistics/') }"
          @click="link('/team-statistics/')"
        >
          {{ $t('teamOverview') }}
        </div>
        <div
          class="mx-2 cursor-pointer"
          :class="{ 'active-menu' : (currentRoute('/customers/') || currentRoute(`/customers/${route.params.id}/`)) }"
          @click="link('/customers/')"
        >
          {{ $t('customers') }}
        </div>
        <div
          class="mx-2 cursor-pointer"
          :class="{ 'active-menu' : (currentRoute('/entries/') || currentRoute(`/entries/${route.params.id}/`)) }"
          @click="link('/entries/')"
        >
          {{ $t('entries') }}
        </div>
      </div>
      <div class="w-1/4 mb-3 flex justify-end items-center pt-1">
        <NuxtLink
          v-if="adminMenu.length"
          :to="adminMenu[0].path"
          :title="$t('admin.title')"
          :aria-label="$t('admin.title')"
          class="mr-6 hover:text-page-title"
          :class="route.path.startsWith('/admin/') ? 'text-page-title' : 'text-filter-text'"
          data-tip="nav-admin"
        >
          <CogIcon />
        </NuxtLink>
        <VMenu :distance="8" placement="bottom-end">
          <div class="flex items-center cursor-pointer" data-tip="user-menu">
            <div class="flex justify-center text-label items-center bg-avatar w-12 h-12 rounded-full mr-3">
              <span>{{ initials(userFullName) }}</span>
            </div>
            <div class="">
              <p>{{ userFullName }}</p>
              <p class="text-sm text-label leading-5">
                {{ position }}
              </p>
            </div>
          </div>

          <template #popper>
            <button
              v-if="tipsStore.tipsOf(page).length"
              v-close-popper
              type="button"
              class="block w-full px-4 py-2 text-left text-sm text-page-title hover:bg-background"
              @click="tipsStore.showTipsOf(page)"
            >
              {{ $t('tips.show') }}
            </button>
            <button
              v-close-popper
              type="button"
              class="block w-full px-4 py-2 text-left text-sm text-page-title hover:bg-background"
              @click="signOut"
            >
              {{ $t('logout') }}
            </button>
          </template>
        </VMenu>
      </div>
    </div>
    <component :is="notice" v-for="(notice, index) in extensions.appBarNotices" :key="index" />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from '#app'
import { useRouteBaseName } from '#i18n'
import { useExtensions } from '~/utils/extensions'
import { useAdminMenu } from '~/utils/adminMenu'
import { initials } from '~/utils/filters'
import CogIcon from '~/assets/svg/cog.svg'
import { useAuthStore } from '~/stores/auth'
import { useSettingsStore } from '~/stores/settings'
import { useTipsStore } from '~/stores/tips'
import { useUsersStore } from '~/stores/users'

const router = useRouter()
const route = useRoute()
const getRouteBaseName = useRouteBaseName()
const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const tipsStore = useTipsStore()
const usersStore = useUsersStore()
const extensions = useExtensions()
const adminMenu = useAdminMenu()

const position = ref('')
const page = computed(() => getRouteBaseName(route))

const userFullName = computed(() => {
  const user = usersStore.getCurrentUser
  if (user.id) {
    return user.givenName + ' ' + user.familyName
  }
  return ''
})

const overtimeLink = computed(() => {
  const url = '/overtime/'
  if (usersStore.canApproveOvertime) {
    return url
  } else {
    return url + usersStore.getCurrentUser.teamId + '/'
  }
})

function signOut () {
  authStore.logout()
}

function link (href) {
  router.push({ path: href })
}

function currentRoute (href) {
  return route.path === href
}
</script>
