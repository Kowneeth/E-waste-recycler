import type {
  ApiError,
  ApiResponse,
  AuthResponse,
  PageResponse,
  ScanRecord,
  WasteItem,
} from '../types/api'

export const TOKEN_KEY = 'userToken'

function token(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers)
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json')
  }
  const bearer = token()
  if (bearer) {
    headers.set('Authorization', `Bearer ${bearer}`)
  }

  const response = await fetch(path, { ...init, headers })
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

export async function register(
  fullName: string,
  email: string,
  password: string,
): Promise<AuthResponse> {
  return request<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ fullName, email, password }),
  })
}

export async function login(
  email: string,
  password: string,
): Promise<AuthResponse> {
  return request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export async function logout(): Promise<void> {
  await request<void>('/api/auth/logout', { method: 'POST' })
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
