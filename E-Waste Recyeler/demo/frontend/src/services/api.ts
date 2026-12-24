import type {
  ApiError,
  ApiResponse,
  AuthResponse,
  PageResponse,
  ScanRecord,
  WasteItem,
} from '../types/api'
import {
  clearAccessToken,
  getAccessToken,
  getRefreshPromise,
  setAccessToken,
  setRefreshPromise,
} from './authStore'

async function request<T>(
  path: string,
  init: RequestInit = {},
  allowRefresh = true,
): Promise<T> {
  const headers = new Headers(init.headers)
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json')
  }
  const bearer = getAccessToken()
  if (bearer) {
    headers.set('Authorization', `Bearer ${bearer}`)
  }

  const response = await fetch(path, {
    ...init,
    headers,
    credentials: 'include',
  })
  if (response.status === 401 && allowRefresh && path !== '/api/auth/login') {
    const refreshed = await refreshAccessToken()
    if (refreshed) {
      return request<T>(path, init, false)
    }
  }
  if (!response.ok) {
    let error: ApiError
    try {
      error = (await response.json()) as ApiError
    } catch {
      error = {
        timestamp: new Date().toISOString(),
        status: response.status,
        error: response.statusText,
        message: 'The server request failed.',
        path,
      }

    }
    throw new Error(error.message)
  }
  if (response.status === 204) {
    return undefined as T
  }
  return response.json() as Promise<T>
}

export async function refreshAccessToken(): Promise<string | null> {
  const existing = getRefreshPromise()
  if (existing) {
    return existing
  }

  const promise = (async () => {
    try {
      const response = await fetch('/api/auth/refresh', {
        method: 'POST',
        credentials: 'include',
      })
      if (!response.ok) {
        clearAccessToken()
        return null
      }
      const auth = await response.json() as AuthResponse
      setAccessToken(auth.token)
      return auth.token
    } catch {
      clearAccessToken()
      return null
    }
  })()
  return setRefreshPromise(promise)
}

export async function register(
  fullName: string,
  email: string,
  password: string,
): Promise<AuthResponse> {
  const response = await request<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ fullName, email, password }),
  })
  setAccessToken(response.token)
  return response
}

export async function login(
  email: string,
  password: string,
): Promise<AuthResponse> {
  const response = await request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  setAccessToken(response.token)
  return response
}

export async function logout(): Promise<void> {
  try {
    await request<void>('/api/auth/logout', { method: 'POST' })
  } finally {
    clearAccessToken()
  }
}

export async function classify(label: string): Promise<WasteItem> {
  return request<WasteItem>(
    `/api/waste?item=${encodeURIComponent(label)}&_=${Date.now()}`,
  )
}

export async function history(
  page = 0,
  size = 20,
): Promise<ApiResponse<PageResponse<ScanRecord>>> {
  return request<ApiResponse<PageResponse<ScanRecord>>>(
    `/api/v1/history?page=${page}&size=${size}&sort=timestamp,desc`,
  )
}
