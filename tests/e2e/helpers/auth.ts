import { Page } from '@playwright/test'
import { MOCK_SESSION } from './fixtures'
import { setupSupabaseMocks, setupUnauthMocks } from './mock'

/**
 * Injects a mock Supabase session directly into localStorage,
 * then navigates to the given route.
 *
 * This bypasses the login form entirely — tests run ~300ms
 * faster per spec compared to filling credentials each time.
 *
 * @param page    Playwright Page object
 * @param route   Initial route after login (default: '/')
 */
export async function loginWithMock(page: Page, route = '/'): Promise<void> {
  // Intercept Supabase before any page loads
  await setupSupabaseMocks(page)

  // Inject session so the React auth listener finds it synchronously
  await page.addInitScript((session) => {
    const key = 'sb-' + location.hostname + '-auth-token'
    localStorage.setItem(key, JSON.stringify(session))
    // Also try the generic key some Supabase versions use
    localStorage.setItem('supabase.auth.token', JSON.stringify(session))
  }, MOCK_SESSION)

  await page.goto(route)
}

/**
 * Logs in through the actual login form.
 * Used only for auth-specific tests (AU-02, AU-03) that need
 * to exercise the form UI itself.
 *
 * @param page      Playwright Page object
 * @param email     Email to type (default: mock email)
 * @param password  Password to type (default: mock password)
 */
export async function loginViaForm(
  page: Page,
  email = 'teste@per5.com.br',
  password = 'senha123',
): Promise<void> {
  await setupSupabaseMocks(page)
  await page.goto('/login')
  await page.fill('input[type="email"]', email)
  await page.fill('#password', password)
  await page.click('button[type="submit"]')
  await page.waitForURL('/')
}

/**
 * Sets up unauthenticated mocks so auth endpoints return 401.
 * Used for route-protection tests (AU-04 through AU-09).
 */
export async function setupUnauthenticatedState(page: Page): Promise<void> {
  await setupUnauthMocks(page)
}
