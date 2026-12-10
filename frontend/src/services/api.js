import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json' },
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 409) {
      error.conflictMessage = 'Ce créneau vient d’être réservé. Veuillez choisir une autre heure.'
    }
    return Promise.reject(error)
  },
)

export function getCsrfCookie() {
  return api.get('/sanctum/csrf-cookie', { baseURL: '/' })
}

export default api
