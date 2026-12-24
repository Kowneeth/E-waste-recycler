import { expect, test } from '@playwright/test'

test('route guard redirects unauthenticated users to login', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Smart E-Waste' })).toBeVisible()
})

test('registers and reaches the dashboard', async ({ page }) => {
  test.skip(
    process.env.RUN_BACKEND_E2E !== '1',
    'Set RUN_BACKEND_E2E=1 with a running backend.',
  )
  await page.goto('/login')
  await page.getByRole('button', { name: /Need an account/i }).click()
  await page.getByLabel('Full name').fill('Phase Six User')
  await page.getByLabel('Email').fill(`phase6-${crypto.randomUUID()}@example.com`)
  await page.getByLabel('Password').fill('password123')
  await page.getByRole('button', { name: 'Register' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
})

test('loads the frozen model metadata on the scanner', async ({ page }) => {
  await page.route('**/api/auth/refresh', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        token: 'test-token',
        tokenType: 'Bearer',
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
      }),
    }))
  await page.goto('/scanner')
  await expect(page.getByText(/baseline-v1 · threshold 0.85/)).toBeVisible()
})
