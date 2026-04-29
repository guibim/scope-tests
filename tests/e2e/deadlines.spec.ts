import { test, expect } from '@playwright/test'
import { loginWithMock } from './helpers/auth'

/**
 * deadlines.spec.ts — Deadlines & Milestones
 *
 * 7 tests covering: heading, search, period filters,
 * filter click stability (regression), project listing.
 */

test.describe('Deadlines', () => {
  test.beforeEach(async ({ page }) => {
    await loginWithMock(page, '/deadlines')
  })

  // DL-01
  test('heading with "Deadline" or "Prazo" is visible', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /deadline|prazo/i })).toBeVisible()
  })

  // DL-02
  test('search field is present and functional', async ({ page }) => {
    const search = page.locator('input[type="search"], input[placeholder*="buscar"], input[placeholder*="pesquisar"]')
    await expect(search.first()).toBeVisible()
    await search.first().fill('Residência')
    // Page must not throw — no error banners
    await expect(page.locator('[class*="error"], [role="alert"]')).not.toBeVisible()
  })

  // DL-03
  test('"Vencido" filter button is present', async ({ page }) => {
    await expect(page.getByText(/vencido/i)).toBeVisible()
  })

  // DL-04
  test('"7 dias" filter button is present', async ({ page }) => {
    await expect(page.getByText(/7 dias/i)).toBeVisible()
  })

  // DL-05
  test('"30 dias" filter button is present', async ({ page }) => {
    await expect(page.getByText(/30 dias/i)).toBeVisible()
  })

  // DL-06 — regression: clicking period filters must not crash the page
  test('clicking a period filter does not break the page', async ({ page }) => {
    await page.getByText(/7 dias/i).first().click()
    await expect(page).toHaveURL(/\/deadlines/)
    await expect(page.locator('[class*="error"], [role="alert"]')).not.toBeVisible()
  })

  // DL-07
  test('at least one project with a deadline is listed', async ({ page }) => {
    // The page should render at least one item from the mock data
    const items = page.locator('table tbody tr, [data-testid*="deadline-item"], li')
    await expect(items.first()).toBeVisible()
  })
})
