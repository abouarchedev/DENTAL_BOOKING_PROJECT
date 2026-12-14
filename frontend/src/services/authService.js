import api, { getCsrfCookie } from './api'

export const authService = {
  async register(details) {
    await getCsrfCookie()
    return api.post('/register', details)
  },
  async login(credentials) {
    await getCsrfCookie()
    return api.post('/login', credentials)
  },
  async logout() {
    await getCsrfCookie()
    return api.post('/logout')
  },
  user: (config) => api.get('/user', config),
}
