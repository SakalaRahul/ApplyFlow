import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import { ApiError, apiRequest } from './api.js'

// Keep the shared context beside its provider; this file is the only approved auth module.
// oxlint-disable-next-line react/only-export-components
export const AuthContext = createContext(null)
const TOKEN_KEY = 'applyflow_token'

const checkToken = async (token) => {
  try {
    const response = await apiRequest('/api/auth/me', { token })
    if (!response.user) throw new ApiError('The server returned an invalid user session.')
    return { status: 'authenticated', token, user: response.user, message: '' }
  } catch (error) {
    if (error.status === 401 || error.status === 404) {
      return {
        status: 'unauthenticated',
        token: null,
        user: null,
        message: 'Your saved session is no longer valid. Please sign in again.',
        clearToken: true,
      }
    }

    return {
      status: 'unavailable',
      token,
      user: null,
      message: error.message || 'Could not verify your session. Please try again.',
    }
  }
}

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(() => {
    const token = sessionStorage.getItem(TOKEN_KEY)
    return {
      status: token ? 'checking' : 'unauthenticated',
      token,
      user: null,
      message: '',
    }
  })

  const verifySession = useCallback(async () => {
    const token = sessionStorage.getItem(TOKEN_KEY)
    if (!token) return
    const result = await checkToken(token)
    const { clearToken, ...nextSession } = result
    if (clearToken) sessionStorage.removeItem(TOKEN_KEY)
    setSession(nextSession)
  }, [])

  useEffect(() => {
    const token = sessionStorage.getItem(TOKEN_KEY)
    if (!token) return undefined

    let active = true
    checkToken(token).then((result) => {
      if (!active) return
      const { clearToken, ...nextSession } = result
      if (clearToken) sessionStorage.removeItem(TOKEN_KEY)
      setSession(nextSession)
    })

    return () => {
      active = false
    }
  }, [])

  const authenticate = useCallback(async (mode, credentials) => {
    const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login'
    const response = await apiRequest(endpoint, { method: 'POST', body: credentials })
    if (!response.token || !response.user) {
      throw new ApiError('The server returned an incomplete sign-in response.')
    }

    try {
      sessionStorage.setItem(TOKEN_KEY, response.token)
    } catch {
      throw new ApiError('This browser could not save your session. Check its storage settings and try again.')
    }

    setSession({
      status: 'authenticated',
      token: response.token,
      user: response.user,
      message: mode === 'register' ? 'Your account was created successfully.' : 'You are signed in.',
    })
  }, [])

  const logout = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY)
    setSession({ status: 'unauthenticated', token: null, user: null, message: '' })
  }, [])

  const retryVerification = useCallback(() => {
    const token = sessionStorage.getItem(TOKEN_KEY)
    if (!token) {
      setSession({ status: 'unauthenticated', token: null, user: null, message: '' })
      return
    }
    setSession({ status: 'checking', token, user: null, message: '' })
    verifySession()
  }, [verifySession])

  const value = useMemo(() => ({
    ...session,
    authenticate,
    logout,
    retryVerification,
  }), [session, authenticate, logout, retryVerification])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
