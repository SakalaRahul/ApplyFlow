const API_ORIGIN = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, status = 0, errors = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

export const apiRequest = async (path, { method = 'GET', token, body } = {}) => {
  if (!API_ORIGIN) {
    throw new ApiError('VITE_API_URL is not configured.', 0)
  }

  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${API_ORIGIN}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
  } catch (error) {
    if (error instanceof TypeError) {
      throw new ApiError('Unable to reach the server. Check your connection and try again.')
    }
    throw error
  }

  let data
  try {
    data = await response.json()
  } catch {
    throw new ApiError('The server returned an invalid response.', response.status)
  }

  if (!response.ok) {
    const errors = Array.isArray(data.errors) ? data.errors : []
    const message = data.message || errors[0]?.message || 'The request could not be completed.'
    throw new ApiError(message, response.status, errors)
  }

  return data
}

export const getApplications = (token, params = {}) =>
  apiRequest(`/api/applications?${new URLSearchParams(
    Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null),
    ),
  ).toString()}`, { token })

export const createApplication = (token, body) =>
  apiRequest('/api/applications', { method: 'POST', token, body })

export const updateApplication = (token, id, body) =>
  apiRequest(`/api/applications/${id}`, { method: 'PUT', token, body })

export const deleteApplication = (token, id) =>
  apiRequest(`/api/applications/${id}`, { method: 'DELETE', token })
