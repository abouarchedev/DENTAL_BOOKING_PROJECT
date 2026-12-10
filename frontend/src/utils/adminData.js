export function getRecords(response) {
  const payload = response?.data
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.data)) return payload.data
  return []
}

export function getPagination(response, fallbackCount = 0) {
  const payload = response?.data
  const page = payload?.meta || payload
  return {
    currentPage: Number(page?.current_page || 1),
    lastPage: Number(page?.last_page || 1),
    total: Number(page?.total ?? fallbackCount),
  }
}

export function getAdminError(error, fallback) {
  const validationMessage = Object.values(error.response?.data?.errors || {}).flat()[0]
  return validationMessage || error.response?.data?.message || fallback
}
