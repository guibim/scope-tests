import { test, expect } from '@playwright/test'
import { loginWithMock } from './helpers/auth'

/**
 * dashboard.spec.ts — Dashboard
 *
 * 9 tests covering: rendering, project listing, archived projects,
 * modal interaction, card navigation, sidebar.
 */

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await loginWithMock(page, '/')
  })

  // DB-01
  test('heading "Dashboard" is visible', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /dashboard/i })).toBeVisible()
  })

  // DB-02
  test('active projects are listed', async ({ page }) => {
    await expect(page.getByText('Residência Alto de Pinheiros')).toBeVisible()
    await expect(page.getByText('Escritório Jardins')).toBeVisible()
  })

  // DB-03
  test('archived project does not appear in the active list', async ({ page }) => {
    // The archived project may appear in a collapsed section — but NOT in the main active list
    const activeSection = page.locator('main, [data-testid="active-projects"]').first()
    await expect(activeSection.getByText('Projeto Encerrado')).not.toBeVisible()
  })

  // DB-04
  test('"Novo Projeto" button is visible', async ({ page }) => {
    await expect(page.getByRole('button', { name: /novo projeto/i })).toBeVisible()
  })

  // DB-05
  test('clicking "Novo Projeto" opens creation modal', async ({ page }) => {
    await page.click('button:has-text("Novo Projeto")')
    await expect(page.locator('input[placeholder*="nome"], input[placeholder*="projeto"]').first())
      .toBeVisible({ timeout: 5_000 })
  })

  // DB-06
  test('clicking a project card navigates to /projeto/:id', async ({ page }) => {
    await page.getByText('Residência Alto de Pinheiros').first().click()
    await expect(page).toHaveURL(/\/projeto\//)
  })

  // DB-07
  test('archived projects section exists on the page', async ({ page }) => {
    await expect(page.getByText(/arquivado/i)).toBeVisible()
  })

  // DB-08
  test('sidebar is visible on desktop', async ({ page }) => {
    await expect(page.locator('aside')).toBeVisible()
  })

  // DB-09
  test('main navigation links are in the sidebar', async ({ page }) => {
    const sidebar = page.locator('aside')
    await expect(sidebar.getByText(/dashboard/i)).toBeVisible()
    await expect(sidebar.getByText(/leads/i)).toBeVisible()
    await expect(sidebar.getByText(/financeiro/i)).toBeVisible()
  })
})
