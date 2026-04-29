import { test, expect } from '@playwright/test'
import { loginWithMock } from './helpers/auth'

/**
 * orcamentos.spec.ts — Budgets / Proposals
 *
 * 15 tests covering: listing, detail view (items, total, duplicate),
 * creation form, edit flow, status control.
 */

test.describe('Orçamentos — listing', () => {
  test.beforeEach(async ({ page }) => {
    await loginWithMock(page, '/orcamentos')
  })

  // OC-01
  test('heading "Orçamento" or "Proposta" is visible', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /orçamento|proposta/i })).toBeVisible()
  })

  // OC-02
  test('mock budgets are listed', async ({ page }) => {
    await expect(page.getByText('202604001')).toBeVisible()
    await expect(page.getByText('202604002')).toBeVisible()
  })

  // OC-03
  test('client names are displayed', async ({ page }) => {
    await expect(page.getByText('Construtora ABC')).toBeVisible()
  })

  // OC-04
  test('new proposal button is visible', async ({ page }) => {
    const btn = page.locator('button:has-text("Nova"), button:has-text("Novo"), button:has-text("Proposta")')
    await expect(btn.first()).toBeVisible()
  })

  // OC-05
  test('budget statuses are displayed', async ({ page }) => {
    await expect(page.getByText(/enviada/i)).toBeVisible()
    await expect(page.getByText(/rascunho/i)).toBeVisible()
  })
})

test.describe('Orçamentos — detail /orcamentos/orc-1', () => {
  test.beforeEach(async ({ page }) => {
    await loginWithMock(page, '/orcamentos/orc-1')
  })

  // OC-06
  test('budget number is displayed', async ({ page }) => {
    await expect(page.getByText('202604001')).toBeVisible()
  })

  // OC-07
  test('client name is displayed in detail', async ({ page }) => {
    await expect(page.getByText('Construtora ABC')).toBeVisible()
  })

  // OC-08
  test('budget line items are listed', async ({ page }) => {
    await expect(page.getByText('Projeto arquitetônico')).toBeVisible()
    await expect(page.getByText('Projeto estrutural')).toBeVisible()
  })

  // OC-09
  test('export PDF button is present', async ({ page }) => {
    const pdfBtn = page.locator('button:has-text("PDF"), [title*="PDF"], [aria-label*="PDF"]')
    await expect(pdfBtn.first()).toBeVisible()
  })

  // OC-10
  test('"Duplicar" button is present', async ({ page }) => {
    await expect(page.getByRole('button', { name: /duplicar/i })).toBeVisible()
  })

  // OC-11
  test('total is calculated and shown (R$ 70.000)', async ({ page }) => {
    await expect(page.getByText(/70[.,]000|R\$\s*70/)).toBeVisible()
  })

  // OC-15
  test('status control is present in detail view', async ({ page }) => {
    const status = page.locator('select, [role="combobox"], button:has-text("Status"), [aria-label*="status"]')
    await expect(status.first()).toBeVisible()
  })
})

test.describe('Orçamentos — creation /orcamentos/novo', () => {
  test.beforeEach(async ({ page }) => {
    await loginWithMock(page, '/orcamentos/novo')
  })

  // OC-12
  test('new budget form renders correctly', async ({ page }) => {
    // Should have either a client/lead selector or a city field
    const hasClient = await page.locator('select, [role="combobox"]').count()
    const hasCity   = await page.locator('input[placeholder*="cidade"], input[name*="cidade"]').count()
    expect(hasClient + hasCity).toBeGreaterThan(0)
  })

  // OC-13
  test('city field is present in the form', async ({ page }) => {
    await expect(
      page.locator('input[placeholder*="cidade"], input[name*="cidade"]').first()
    ).toBeVisible()
  })
})

test.describe('Orçamentos — edit /orcamentos/orc-1/editar', () => {
  // OC-14
  test('editing an existing budget loads its data', async ({ page }) => {
    await loginWithMock(page, '/orcamentos/orc-1/editar')
    await expect(page.locator('input[value*="São Paulo"], input:has-text("São Paulo")')).toBeVisible()
  })
})
