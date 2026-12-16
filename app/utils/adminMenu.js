import { computed } from 'vue'
import { useUsersStore } from '~/stores/users'
import { useExtensions } from '~/utils/extensions'

const MENU = [
  { path: '/admin/users/', label: 'admin.users.title', permission: 'users.update' },
  { path: '/admin/roles/', label: 'admin.roles.title', permission: 'roles.update' }
]

/**
 * The sections of Admin that whoever is signed in may open: this app's own and those a layer
 * registered. Admin is for those who set something up there, so someone who can only read users,
 * as everyone can for picking a colleague, has no section and no way in from the app bar.
 */
export function useAdminMenu () {
  const usersStore = useUsersStore()
  const extensions = useExtensions()

  return computed(() => [...MENU, ...extensions.adminMenuItems].filter(item =>
    (!item.permission || usersStore.can(item.permission)) && (!item.isVisible || item.isVisible())
  ))
}
