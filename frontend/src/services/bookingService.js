import api, { getCsrfCookie } from './api'

async function postPublic(path, payload) {
  await getCsrfCookie()
  return api.post(path, payload)
}

export const bookingService = {
  dentists: (config) => api.get('/dentists', config),
  services: (config) => api.get('/services', config),
  slots: (params, config = {}) => api.get('/available-slots', { ...config, params }),
  create: (payload) => postPublic('/appointments', payload),
  lookup: (payload) => postPublic('/appointments/lookup', payload),
  cancellationRequest: (payload) => postPublic('/appointments/cancellation-request', payload),
  rescheduleRequest: (payload) => postPublic('/appointments/reschedule-request', payload),
}
