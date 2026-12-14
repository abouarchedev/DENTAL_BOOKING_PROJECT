import axios from 'axios'
import { useCallback, useEffect, useState } from 'react'
import { bookingService } from '../services/bookingService'

export default function useAvailableSlots(serviceId, date, dentistId) {
  const [requestNumber, setRequestNumber] = useState(0)
  const [state, setState] = useState(null)
  const requestKey = `${serviceId || ''}:${date || ''}:${dentistId || ''}:${requestNumber}`

  useEffect(() => {
    if (!serviceId || !date) return undefined

    const controller = new AbortController()

    bookingService.slots(
      { service_id: Number(serviceId), date, dentist_id: dentistId || undefined },
      { signal: controller.signal },
    )
      .then((response) => {
        if (!Array.isArray(response.data.slots)) {
          throw new Error('La réponse des disponibilités est invalide.')
        }
        setState({ key: requestKey, slots: response.data.slots, error: '' })
      })
      .catch((error) => {
        if (axios.isCancel(error)) return
        setState({
          key: requestKey,
          slots: [],
          error: error.response?.data?.message || 'Impossible de charger les créneaux. Veuillez réessayer.',
        })
      })

    return () => controller.abort()
  }, [serviceId, date, dentistId, requestKey])

  const refresh = useCallback(() => setRequestNumber((number) => number + 1), [])

  const hasSelection = Boolean(serviceId && date)
  const isCurrentRequest = state?.key === requestKey

  return {
    slots: hasSelection && isCurrentRequest ? state.slots : [],
    loading: hasSelection && !isCurrentRequest,
    error: hasSelection && isCurrentRequest ? state.error : '',
    refresh,
  }
}
