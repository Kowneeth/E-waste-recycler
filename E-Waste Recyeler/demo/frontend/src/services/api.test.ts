import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAccessToken, getAccessToken, setAccessToken } from './authStore'
import { logout } from './api'

describe('logout', () => {
  beforeEach(() => {
    clearAccessToken()
    setAccessToken('access-token')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('clears the in-memory access token when the request fails', async () => {
    await expect(logout()).rejects.toThrow('offline')
    expect(getAccessToken()).toBeNull()
  })
})
