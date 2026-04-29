import { test, expect } from '@playwright/test'
import { loginWithMock } from './helpers/auth'

/**
 * financeiro.spec.ts — Financial Panel
 *
 * 9 tests covering: table rendering, column presence,
 * totals row, value display, and filter controls.
 */

test.describe('Financeiro', () => {
  test.beforeEach(async ({ page }) => {
    await loginWithMock(page, '/financeiro')
  })

  // FN-01
  test('heading "Financeiro" is visible', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /financeiro/i })).toBeVisible()
  })

  // FN-02
  test('projects appear in the financial table', async ({ page }) => {
    await expect(page.getByText('Residência Alto de Pinheiros')).toBeVisible()
    await expect(page.getByText('Escritório Jardins')).toBeVisible()
  })

  // FN-03
  test('"Valor Orçado" column is present', async ({ page }) => {
    await expect(page.getByText(/orçado/i)).toBeVisible()
  })

  // FN-04
  test('"Valor Contratado" column is present', async ({ page }) => {
    await expect(page.getByText(/contratado/i)).toBeVisible()
  })

  // FN-05
  test('"Valor Recebido" column is present', async ({ page }) => {
    await expect(page.getByText(/recebido/i)).toBeVisible()
  })

  // FN-06
  test('totals row appears in table footer', async ({ page }) => {
    await expect(page.getByText(/total/i)).toBeVisible()
  })

  // FN-07
  test('status filter control is present', async ({ page }) => {
    const filter = page.locator('select, [role="combobox"], button:has-text("Status"), [aria-label*="status"]')
    await expect(filter.first()).toBeVisible()
  })

  // FN-08
  test('year filter control is present', async ({ page }) => {
    const yearFilter = page.locator('select, [role="combobox"], input[type="number"], [aria-label*="ano"]')
    await expect(yearFilter.first()).toBeVisible()
  })

  // FN-09
  test('mock value R$ 150.000 is displayed for Residência', async ({ page }) => {
    await expect(page.getByText(/150[.,]000|150\.000/)).toBeVisible()
  })
})
