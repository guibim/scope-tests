import { test, expect } from '@playwright/test'
import { loginWithMock, loginViaForm, setupUnauthenticatedState } from './helpers/auth'
import { setupSupabaseMocks, setupUnauthMocks } from './helpers/mock'

/**
 * auth.spec.ts — Authentication
 *
 * 14 tests covering:
 *   - Login form rendering and behaviour
 *   - Route protection (6 routes)
 *   - Logout flow
 *   - Post-login header state
 */

test.describe('Authentication — login form', () => {
  // AU-01
  test('login form displays all required fields', async ({ page }) => {
    await setupSupabaseMocks(page)
    await page.goto('/login')
    await expect(page.locator('input[type="email"]')).toBeVisible()
    await expect(page.locator('#password')).toBeVisible()
    await expect(page.getByRole('button', { name: /entrar/i })).toBeVisible()
    await expect(page.getByText(/scope/i)).toBeVisible()
  })

  // AU-02
  test('valid login redirects to /', async ({ page }) => {
    await loginViaForm(page)
    await expect(page).toHaveURL('/')
    await expect(page.getByText(/scope/i)).toBeVisible()
  })

  // AU-03
  test('invalid login shows error and stays on /login', async ({ page }) => {
    await setupUnauthMocks(page)
    await page.goto('/login')
    await page.fill('input[type="email"]', 'errado@test.com')
    await page.fill('#password', 'senhaerrada')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/login/)
    // error must be visually distinct (red / error role)
    const error = page.locator('[class*="error"], [class*="red"], [role="alert"]')
    await expect(error.first()).toBeVisible({ timeout: 8_000 })
  })
})

test.describe('Authentication — route protection', () => {
  const PROTECTED_ROUTES = [
    '/',
    '/leads',
    '/financeiro',
    '/orcamentos',
    '/deadlines',
    '/globaltasks',
  ]

  for (const route of PROTECTED_ROUTES) {
    // AU-04 → AU-09
    test(`unauthenticated access to ${route} redirects to /login`, async ({ page }) => {
      await setupUnauthenticatedState(page)
      await page.goto(route)
      await expect(page).toHaveURL(/\/login/, { timeout: 10_000 })
    })
  }
})

test.describe('Authentication — logout', () => {
  test.beforeEach(async ({ page }) => {
    await loginWithMock(page, '/')
  })

  // AU-10
  test('Sair button is visible in header', async ({ page }) => {
    await expect(page.locator('[title="Sair"]')).toBeVisible()
  })

  // AU-11
  test('clicking Sair redirects to /login', async ({ page }) => {
    await page.click('[title="Sair"]')
    await expect(page).toHaveURL(/\/login/, { timeout: 8_000 })
  })

  // AU-12
  test('after logout the user email disappears from header', async ({ page }) => {
    const email = 'teste@per5.com.br'
    await expect(page.getByText(email)).toBeVisible()
    await page.click('[title="Sair"]')
    await expect(page).toHaveURL(/\/login/)
    await expect(page.getByText(email)).not.toBeVisible()
  })
})

test.describe('Authentication — post-login header', () => {
  test.beforeEach(async ({ page }) => {
    await loginWithMock(page, '/')
  })

  // AU-13
  test('user email appears in header after login', async ({ page }) => {
    await expect(page.getByText('teste@per5.com.br')).toBeVisible()
  })

  // AU-14
  test('theme toggle button is available in header', async ({ page }) => {
    const toggle = page.locator('[title*="tema"], [aria-label*="tema"], [title*="theme"]')
    await expect(toggle.first()).toBeVisible()
  })
})
