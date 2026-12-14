import { reactive, markRaw } from 'vue'

/**
 * The places where a Nuxt layer can add to the app without the app knowing what it adds. The public
 * build registers nothing here; the hosted build extends a private layer whose plugin does.
 */
const extensions = reactive({
  adminMenuItems: [],
  appBarNotices: [],
  apiErrorHandlers: []
})

/**
 * A link in the Admin menu. The page itself comes from the layer's own `pages/admin/`.
 *
 * @param {{ path: string, label: string, permission?: string, isVisible?: () => boolean }} item
 *   `label` is an i18n key; `isVisible` is checked on top of the permission
 */
export function registerAdminMenuItem (item) {
  extensions.adminMenuItems.push(markRaw(item))
}

/**
 * A component shown full-width under the app bar on every page. It decides itself whether it renders.
 */
export function registerAppBarNotice (component) {
  extensions.appBarNotices.push(markRaw(component))
}

/**
 * Called with every failed API response, before the error reaches the caller.
 *
 * @param {(error: import('axios').AxiosError) => void | Promise<void>} handler
 */
export function registerApiErrorHandler (handler) {
  extensions.apiErrorHandlers.push(handler)
}

export function useExtensions () {
  return extensions
}
