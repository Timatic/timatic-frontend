import axios from 'axios'
import * as qs from 'qs'
import { readToken } from '~/utils/tokenStorage'

let _instance = null

export function getTimaticApi () {
  if (_instance) {
    return _instance
  }

  const baseURL = 'https://api.' + document.location.hostname

  const instance = axios.create({
    baseURL,
    paramsSerializer: (params) => qs.stringify(params, { arrayFormat: 'brackets' })
  })

  // Compat shims matching @nuxtjs/axios $-prefixed methods (return response.data directly)
  instance.$get = (url, config) => instance.get(url, config).then(r => r.data)
  instance.$post = (url, data, config) => instance.post(url, data, config).then(r => r.data)
  instance.$put = (url, data, config) => instance.put(url, data, config).then(r => r.data)
  instance.$patch = (url, data, config) => instance.patch(url, data, config).then(r => r.data)
  instance.$delete = (url, config) => instance.delete(url, config).then(r => r.data)

  instance.interceptors.request.use((config) => {
    const token = readToken()

    if (token) {
      config.headers.Authorization = 'Bearer ' + token
    }

    return config
  })

  instance.interceptors.response.use(
    response => response,
    (error) => {
      // The installation went read-only: tell the user, and refresh the settings so the banner shows
      if (error.response?.status === 402) {
        return Promise.all([import('vue-toast-notification'), import('~/stores/settings')])
          .then(([{ useToast }, { useSettingsStore }]) => {
            useToast().error(error.response.data?.errors?.[0]?.detail ?? 'Timatic is read-only.')
            return useSettingsStore().fetch()
          })
          .then(() => Promise.reject(error))
      }
      if (error.response?.status === 401) {
        return import('~/stores/auth')
          .then(({ useAuthStore }) => useAuthStore().reauthenticate(window.location.pathname + window.location.search))
          .then(() => Promise.reject(error))
      }
      console.error(error)
      return Promise.reject(error)
    }
  )

  _instance = instance
  return _instance
}
