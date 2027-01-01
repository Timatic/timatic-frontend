import { computed } from 'vue'
import { useUsersStore } from '~/stores/users'
import { useExtensions } from '~/utils/extensions'

const MENU = [
  { path: '/admin/users/', label: 'admin.users.title', permission: 'users.update' },
  { path: '/admin/roles/', label: 'admin.roles.title', permission: 'roles.update' },
  { path: '/admin/budget-types/', label: 'admin.budgetTypes.title', permission: 'budget-types.update' }
]

export function useAdminMenu () {
  const usersStore = useUsersStore()
  const extensions = useExtensions()

  return computed(() => [...MENU, ...extensions.adminMenuItems].filter(item =>
    (!item.permission || usersStore.can(item.permission)) && (!item.isVisible || item.isVisible())
  ))
}
