import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthPage } from './AuthPage'
import { login } from '../../services/api'
import { getAccessToken, setAccessToken } from '../../services/authStore'

vi.mock('../../services/api', () => ({
  TOKEN_KEY: 'userToken',
  login: vi.fn(),
  register: vi.fn(),
}))

describe('AuthPage', () => {
  beforeEach(() => {
    vi.mocked(login).mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it('shows login controls and allows registration mode', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('button', { name: 'Login' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: /Need an account/i }))
    expect(screen.getByRole('button', { name: 'Register' })).toBeVisible()
    expect(screen.getByLabelText('Full name')).toBeVisible()
  })

  it('stores a returned JWT after login', async () => {
    const user = userEvent.setup()
    vi.mocked(login).mockImplementation(async () => {
      setAccessToken('test-token')
      return {
        token: 'test-token',
        tokenType: 'Bearer',
        expiresAt: '2026-12-25T00:00:00Z',
      }
    })
    render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('Email'), 'eco@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Login' }))

    await waitFor(() =>
      expect(getAccessToken()).toBe('test-token'))
  })
})
