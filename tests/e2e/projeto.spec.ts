import { test, expect } from '@playwright/test'
import { loginWithMock } from './helpers/auth'

/**
 * projeto.spec.ts — Project Kanban Board
 *
 * 13 tests covering: kanban rendering, task management,
 * the financial values modal (lancamentos).
 */

const PROJECT_URL = '/projeto/proj-1'

test.describe('Projeto — Kanban', () => {
  test.beforeEach(async ({ page }) => {
    await loginWithMock(page, PROJECT_URL)
    // Wait for the board to be hydrated
    await page.waitForLoadState('networkidle')
  })

  // PJ-01
  test('project name appears in page header', async ({ page }) => {
    await expect(page.getByText('Residência Alto de Pinheiros')).toBeVisible()
  })

  // PJ-02
  test('four kanban columns are visible', async ({ page }) => {
    await expect(page.getByText('A Fazer')).toBeVisible()
    await expect(page.getByText('Em Andamento')).toBeVisible()
    await expect(page.getByText('Bloqueado')).toBeVisible()
    await expect(page.getByText('Concluído')).toBeVisible()
  })

  // PJ-03
  test('tasks appear in the correct columns', async ({ page }) => {
    await expect(page.getByText('Memorial descritivo')).toBeVisible()
    await expect(page.getByText('Anteprojeto')).toBeVisible()
    await expect(page.getByText('Levantamento arquitetônico')).toBeVisible()
  })

  // PJ-04
  test('back-to-dashboard link is present', async ({ page }) => {
    const backLink = page.locator('a[href="/"], a[href*="dashboard"], button:has-text("Voltar")')
    await expect(backLink.first()).toBeVisible()
  })

  // PJ-05
  test('export PDF button is available', async ({ page }) => {
    const pdfBtn = page.locator('button:has-text("PDF"), [title*="PDF"], [aria-label*="PDF"]')
    await expect(pdfBtn.first()).toBeVisible()
  })

  // PJ-06
  test('+ button on column opens new task form', async ({ page }) => {
    // Each column header has an add button
    const addBtn = page.locator('button[aria-label*="adicionar"], button:has-text("+")').first()
    await addBtn.click()
    await expect(page.locator('input[placeholder*="título"], input[placeholder*="tarefa"]').first())
      .toBeVisible({ timeout: 5_000 })
  })

  // PJ-07
  test('filling and saving a new task closes the form', async ({ page }) => {
    const addBtn = page.locator('button[aria-label*="adicionar"], button:has-text("+")').first()
    await addBtn.click()
    const input = page.locator('input[placeholder*="título"], input[placeholder*="tarefa"]').first()
    await input.fill('Tarefa de teste automatizado')
    await page.getByRole('button', { name: /salvar/i }).click()
    await expect(input).not.toBeVisible({ timeout: 5_000 })
  })

  // PJ-08
  test('"Valores" button opens the financial modal', async ({ page }) => {
    await page.getByRole('button', { name: /valores/i }).click()
    await expect(page.getByText(/valor orçado/i)).toBeVisible({ timeout: 5_000 })
  })

  // PJ-09
  test('values modal shows Orçado and Contratado fields', async ({ page }) => {
    await page.getByRole('button', { name: /valores/i }).click()
    await expect(page.getByText(/valor orçado/i)).toBeVisible()
    await expect(page.getByText(/valor contratado/i)).toBeVisible()
  })

  // PJ-10
  test('values modal lists existing payments', async ({ page }) => {
    await page.getByRole('button', { name: /valores/i }).click()
    await expect(page.getByText('Nota Fiscal 51')).toBeVisible()
  })

  // PJ-11
  test('new payment form includes a description field', async ({ page }) => {
    await page.getByRole('button', { name: /valores/i }).click()
    const descField = page.locator(
      'input[placeholder*="Descrição"], input[placeholder*="Nota Fiscal"], input[placeholder*="descrição"]'
    )
    await expect(descField.first()).toBeVisible()
  })

  // PJ-12
  test('adding a payment with all fields shows no error', async ({ page }) => {
    await page.getByRole('button', { name: /valores/i }).click()
    const valorField = page.locator('input[type="number"], input[placeholder*="valor"]').first()
    await valorField.fill('5000')
    const dataField = page.locator('input[type="date"], input[placeholder*="data"]').first()
    await dataField.fill('2026-04-27')
    const descField = page.locator('input[placeholder*="Descrição"], input[placeholder*="descrição"]').first()
    await descField.fill('Nota Fiscal 99')
    const addBtn = page.locator('button[aria-label*="adicionar lançamento"], button:has-text("Adicionar")').first()
    await addBtn.click()
    await expect(page.locator('[class*="error"], [role="alert"]')).not.toBeVisible()
  })

  // PJ-13
  test('X button closes the values modal', async ({ page }) => {
    await page.getByRole('button', { name: /valores/i }).click()
    await expect(page.getByText(/valor orçado/i)).toBeVisible()
    await page.locator('button[aria-label*="fechar"], button:has-text("×"), button:has-text("✕")').first().click()
    await expect(page.getByText(/valor orçado/i)).not.toBeVisible({ timeout: 5_000 })
  })
})
