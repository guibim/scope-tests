import { test, expect } from '@playwright/test'
import { loginWithMock } from './helpers/auth'

/**
 * leads.spec.ts — CRM / Leads
 *
 * 12 tests covering: lead listing, create modal,
 * lead detail page, search and status filters.
 */

test.describe('Leads — listing', () => {
  test.beforeEach(async ({ page }) => {
    await loginWithMock(page, '/leads')
  })

  // LD-01
  test('heading "Leads" is visible', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /leads/i })).toBeVisible()
  })

  // LD-02
  test('mock leads appear in the table', async ({ page }) => {
    await expect(page.getByText('Construtora ABC')).toBeVisible()
    await expect(page.getByText('João Arquiteto')).toBeVisible()
  })

  // LD-03
  test('lead emails are displayed', async ({ page }) => {
    await expect(page.getByText('abc@construtora.com')).toBeVisible()
  })

  // LD-04
  test('"Novo Lead" button is visible', async ({ page }) => {
    await expect(page.getByRole('button', { name: /novo lead/i })).toBeVisible()
  })

  // LD-11
  test('search field is present', async ({ page }) => {
    const search = page.locator('input[type="search"], input[placeholder*="buscar"], input[placeholder*="pesquisar"]')
    await expect(search.first()).toBeVisible()
  })

  // LD-12
  test('status filter controls are present', async ({ page }) => {
    const filter = page.locator('select, [role="combobox"], button:has-text("Status"), [aria-label*="status"]')
    await expect(filter.first()).toBeVisible()
  })
})

test.describe('Leads — create modal', () => {
  test.beforeEach(async ({ page }) => {
    await loginWithMock(page, '/leads')
    await page.click('button:has-text("Novo Lead")')
    await expect(page.getByRole('heading', { name: /novo lead/i })).toBeVisible({ timeout: 5_000 })
  })

  // LD-05
  test('clicking "Novo Lead" opens the modal', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /novo lead/i })).toBeVisible()
  })

  // LD-06
  test('form shows required fields: name and email', async ({ page }) => {
    await expect(page.locator('input[placeholder*="nome"], input[name*="nome"]').first()).toBeVisible()
    await expect(page.locator('input[type="email"]')).toBeVisible()
  })

  // LD-07
  test('cancel button closes the modal', async ({ page }) => {
    await page.getByRole('button', { name: /cancelar/i }).click()
    await expect(page.getByRole('heading', { name: /novo lead/i })).not.toBeVisible({ timeout: 5_000 })
  })

  // LD-08
  test('submitting the form closes the modal', async ({ page }) => {
    await page.locator('input[placeholder*="nome"], input[name*="nome"]').first().fill('Lead de Teste Automatizado')
    await page.locator('input[type="email"]').fill('teste.auto@lead.com')
    await page.getByRole('button', { name: /salvar/i }).click()
    await expect(page.getByRole('heading', { name: /novo lead/i })).not.toBeVisible({ timeout: 8_000 })
  })
})

test.describe('Leads — detail page', () => {
  // LD-09
  test('lead detail page loads with name', async ({ page }) => {
    await loginWithMock(page, '/lead/construtora-abc')
    await expect(page.getByText('Construtora ABC')).toBeVisible()
  })

  // LD-10
  test('lead detail shows associated projects', async ({ page }) => {
    await loginWithMock(page, '/lead/construtora-abc')
    await expect(page.getByText('Residência Alto de Pinheiros')).toBeVisible()
  })
})
