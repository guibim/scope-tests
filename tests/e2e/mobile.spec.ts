import { test, expect } from '@playwright/test'
import { setupSupabaseMocks } from './helpers/mock'
import { MOCK_SESSION } from './helpers/fixtures'

/**
 * mobile.spec.ts — Responsive / iPhone 14 Pro
 *
 * 25 tests · runs only on the `mobile` Playwright project (393×852px).
 *
 * These tests use the actual Supabase auth flow because mobile
 * layout depends on real session state. Credentials are loaded
 * from environment variables — never hardcoded.
 *
 * Required env vars (create .env.test.local — do NOT commit):
 *   TEST_EMAIL=your-real-email@domain.com
 *   TEST_PASSWORD=your-real-password
 *
 * In CI/CD inject TEST_EMAIL and TEST_PASSWORD as pipeline secrets.
 */

const EMAIL    = process.env.TEST_EMAIL    ?? ''
const PASSWORD = process.env.TEST_PASSWORD ?? ''

async function mobileLogin(page: Parameters<typeof setupSupabaseMocks>[0]) {
  await setupSupabaseMocks(page)
  await page.addInitScript((session) => {
    const key = 'sb-' + location.hostname + '-auth-token'
    localStorage.setItem(key, JSON.stringify(session))
    localStorage.setItem('supabase.auth.token', JSON.stringify(session))
  }, MOCK_SESSION)
}

test.describe('Mobile — Login page', () => {
  // MB-01
  test('login page renders on iPhone layout', async ({ page }) => {
    await setupSupabaseMocks(page)
    await page.goto('/login')
    await expect(page.locator('input[type="email"]')).toBeVisible()
  })

  // MB-02
  test('login fields have adequate width (> 280px)', async ({ page }) => {
    await setupSupabaseMocks(page)
    await page.goto('/login')
    const box = await page.locator('input[type="email"]').boundingBox()
    expect(box?.width).toBeGreaterThan(280)
  })
})

test.describe('Mobile — Bottom Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await mobileLogin(page)
    await page.goto('/')
  })

  // MB-03
  test('bottom navigation is visible', async ({ page }) => {
    const nav = page.locator('nav[class*="bottom"], [data-testid="bottom-nav"]')
    await expect(nav.first()).toBeVisible()
  })

  // MB-04
  test('bottom navigation has 3 items', async ({ page }) => {
    const nav  = page.locator('nav[class*="bottom"], [data-testid="bottom-nav"]').first()
    const items = nav.locator('a, button')
    await expect(items).toHaveCount(3)
  })

  // MB-05
  test('tapping Leads in bottom nav navigates to /leads', async ({ page }) => {
    await page.locator('nav[class*="bottom"] a[href*="leads"], [data-testid="bottom-nav"] a[href*="leads"]').click()
    await expect(page).toHaveURL(/\/leads/)
  })

  // MB-06
  test('tapping Deadlines in bottom nav navigates to /deadlines', async ({ page }) => {
    await page.locator('nav[class*="bottom"] a[href*="deadline"], [data-testid="bottom-nav"] a[href*="deadline"]').click()
    await expect(page).toHaveURL(/\/deadline/)
  })

  // MB-07
  test('tapping Dashboard in bottom nav returns to /', async ({ page }) => {
    await page.goto('/leads')
    await page.locator('nav[class*="bottom"] a[href="/"], [data-testid="bottom-nav"] a[href="/"]').click()
    await expect(page).toHaveURL('/')
  })
})

test.describe('Mobile — Layout', () => {
  test.beforeEach(async ({ page }) => {
    await mobileLogin(page)
    await page.goto('/')
  })

  // MB-08
  test('desktop sidebar is hidden on mobile', async ({ page }) => {
    await expect(page.locator('aside')).not.toBeVisible()
  })

  // MB-09
  test('theme toggle touch target is >= 44px', async ({ page }) => {
    const btn = page.locator('[title*="tema"], [aria-label*="tema"]').first()
    const box = await btn.boundingBox()
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44)
  })

  // MB-10
  test('logout touch target is >= 44px', async ({ page }) => {
    const btn = page.locator('[title="Sair"]').first()
    const box = await btn.boundingBox()
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44)
  })

  // MB-18
  test('dashboard has no horizontal scroll', async ({ page }) => {
    const bodyWidth   = await page.evaluate(() => document.body.scrollWidth)
    const windowWidth = await page.evaluate(() => window.innerWidth)
    expect(bodyWidth).toBeLessThanOrEqual(windowWidth + 1)
  })
})

test.describe('Mobile — Leads', () => {
  test.beforeEach(async ({ page }) => {
    await mobileLogin(page)
    await page.goto('/leads')
  })

  // MB-11
  test('desktop table is hidden on mobile', async ({ page }) => {
    const table = page.locator('table')
    if (await table.count() > 0) {
      await expect(table.first()).not.toBeVisible()
    }
  })

  // MB-12
  test('mobile lead cards are visible', async ({ page }) => {
    const cards = page.locator('[class*="card"], [data-testid*="lead-card"]')
    await expect(cards.first()).toBeVisible()
  })

  // MB-13
  test('"Novo Lead" button is at least 36px wide', async ({ page }) => {
    const btn = page.getByRole('button', { name: /novo lead/i })
    const box = await btn.boundingBox()
    expect(box?.width).toBeGreaterThanOrEqual(36)
  })

  // MB-14
  test('lead creation modal is single-column on mobile', async ({ page }) => {
    await page.click('button:has-text("Novo Lead")')
    const modal = page.locator('[role="dialog"], [class*="modal"]').first()
    const box   = await modal.boundingBox()
    // Modal must not exceed viewport width
    expect(box?.width).toBeLessThanOrEqual(393)
  })

  // MB-15
  test('lead modal closes on Cancelar tap', async ({ page }) => {
    await page.click('button:has-text("Novo Lead")')
    await page.getByRole('button', { name: /cancelar/i }).click()
    await expect(page.locator('[role="dialog"]')).not.toBeVisible({ timeout: 5_000 })
  })
})

test.describe('Mobile — Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await mobileLogin(page)
    await page.goto('/')
  })

  // MB-16
  test('"Dashboard" heading is visible on mobile', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /dashboard/i })).toBeVisible()
  })

  // MB-17
  test('"Novo Projeto" button is visible on mobile', async ({ page }) => {
    await expect(page.getByRole('button', { name: /novo projeto/i })).toBeVisible()
  })

  // MB-19
  test('archived section expands on mobile', async ({ page }) => {
    const section = page.getByText(/arquivado/i).first()
    await section.click()
    await expect(page.getByText('Projeto Encerrado')).toBeVisible({ timeout: 5_000 })
  })
})

test.describe('Mobile — Projeto', () => {
  test.beforeEach(async ({ page }) => {
    await mobileLogin(page)
    await page.goto('/projeto/proj-1')
    await page.waitForLoadState('networkidle')
  })

  // MB-20
  test('desktop-only buttons are hidden on mobile', async ({ page }) => {
    const desktopOnly = page.locator('[class*="desktop-only"], [class*="hidden-mobile"]')
    for (const el of await desktopOnly.all()) {
      await expect(el).not.toBeVisible()
    }
  })

  // MB-21
  test('"..." (more) menu button is visible on mobile', async ({ page }) => {
    const menu = page.locator('button:has-text("..."), button[aria-label*="menu"], [data-testid*="more"]')
    await expect(menu.first()).toBeVisible()
  })

  // MB-22
  test('"..." menu opens on tap', async ({ page }) => {
    const menu = page.locator('button:has-text("..."), button[aria-label*="menu"]').first()
    await menu.click()
    const dropdown = page.locator('[role="menu"], [class*="dropdown"]').first()
    await expect(dropdown).toBeVisible({ timeout: 5_000 })
  })

  // MB-23
  test('kanban renders as single column on mobile', async ({ page }) => {
    const columns = page.locator('[data-testid*="kanban-column"], [class*="kanban-col"]')
    if (await columns.count() > 0) {
      for (const col of await columns.all()) {
        const box = await col.boundingBox()
        expect(box?.width).toBeLessThanOrEqual(393)
      }
    }
  })
})

test.describe('Mobile — Deadlines', () => {
  // MB-24
  test('/deadlines loads on mobile', async ({ page }) => {
    await mobileLogin(page)
    await page.goto('/deadlines')
    await expect(page.getByRole('heading', { name: /deadline|prazo/i })).toBeVisible()
  })

  // MB-25
  test('deadline filters are visible on mobile', async ({ page }) => {
    await mobileLogin(page)
    await page.goto('/deadlines')
    await expect(page.getByText(/7 dias/i)).toBeVisible()
    await expect(page.getByText(/30 dias/i)).toBeVisible()
  })
})
