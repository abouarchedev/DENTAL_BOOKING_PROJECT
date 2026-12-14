import { useEffect, useState } from 'react'
import { authService } from '../services/authService'
import api, { getCsrfCookie } from '../services/api'
import { AuthContext } from './AuthContext'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()

    authService.user({ signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setUser(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setUser(null)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [])

  async function login(credentials) {
    const { data } = await authService.login(credentials)
    setUser(data)
  }

  async function register(details) {
    const { data } = await authService.register(details)
    setUser(data)
  }

  async function updateProfile(profile) {
    await getCsrfCookie()
    const { data } = await api.patch('/me/profile', profile)
    setUser(data)
  }

  async function changePassword(values) {
    await getCsrfCookie()
    await api.put('/me/password', values)
  }

  async function logout() {
    try {
      await authService.logout()
    } catch (error) {
      if (error.response?.status !== 401) throw error
    }

    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, register, updateProfile, changePassword, loading, isAuthenticated: Boolean(user) }}>
      {children}
    </AuthContext.Provider>
  )
}
