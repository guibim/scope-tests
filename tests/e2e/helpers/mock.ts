import { Page } from '@playwright/test'
import {
  MOCK_SESSION,
  MOCK_USER,
  MOCK_PROJECTS,
  MOCK_TASKS,
  MOCK_PAYMENTS,
  MOCK_LEADS,
  MOCK_ORCAMENTOS,
} from './fixtures'

/**
 * Sets up all Supabase network interceptors.
 *
 * Every request to `**/auth/v1/**` and `**/rest/v1/**` is
 * intercepted BEFORE it leaves the browser — the Supabase
 * production database is never reached.
 */
export async function setupSupabaseMocks(page: Page): Promise<void> {
  // ── Auth endpoints ─────────────────────────────────────────────────────────

  // POST /auth/v1/token  (login)
  await page.route('**/auth/v1/token**', async (route) => {
    const method = route.request().method()
    if (method === 'POST') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_SESSION),
      })
    } else {
      await route.continue()
    }
  })

  // GET /auth/v1/user  (session validation)
  await page.route('**/auth/v1/user*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_USER),
    })
  })

  // POST /auth/v1/logout
  await page.route('**/auth/v1/logout**', async (route) => {
    await route.fulfill({ status: 204, body: '' })
  })

  // ── REST endpoints ─────────────────────────────────────────────────────────

  // Projects
  await page.route('**/rest/v1/projetos**', async (route) => {
    if (route.request().method() === 'POST') {
      const body = JSON.parse(route.request().postData() ?? '{}')
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'proj-new', ...body }),
      })
    } else {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_PROJECTS),
      })
    }
  })

  // Tasks
  await page.route('**/rest/v1/tarefas**', async (route) => {
    if (route.request().method() === 'POST') {
      const body = JSON.parse(route.request().postData() ?? '{}')
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'task-new', status: 'todo', ...body }),
      })
    } else {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_TASKS),
      })
    }
  })

  // Payments / lancamentos
  await page.route('**/rest/v1/pagamentos**', async (route) => {
    if (route.request().method() === 'POST') {
      const body = JSON.parse(route.request().postData() ?? '{}')
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'pag-new', ...body }),
      })
    } else {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_PAYMENTS),
      })
    }
  })

  // Leads
  await page.route('**/rest/v1/leads**', async (route) => {
    if (route.request().method() === 'POST') {
      const body = JSON.parse(route.request().postData() ?? '{}')
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'lead-new', ...body }),
      })
    } else {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_LEADS),
      })
    }
  })

  // Orcamentos
  await page.route('**/rest/v1/orcamentos**', async (route) => {
    if (route.request().method() === 'POST') {
      const body = JSON.parse(route.request().postData() ?? '{}')
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'orc-new', numero: 202604999, ...body }),
      })
    } else {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_ORCAMENTOS),
      })
    }
  })
}

/**
 * Mocks for unauthenticated state.
 * Auth endpoints return 401 so the app redirects to /login.
 */
export async function setupUnauthMocks(page: Page): Promise<void> {
  await page.route('**/auth/v1/user*', async (route) => {
    await route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'JWT expired' }),
    })
  })

  await page.route('**/auth/v1/token**', async (route) => {
    await route.fulfill({
      status: 400,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'invalid_grant', error_description: 'Invalid login credentials' }),
    })
  })
}
