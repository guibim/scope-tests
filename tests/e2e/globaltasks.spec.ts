import { test, expect } from '@playwright/test'
import { loginWithMock } from './helpers/auth'

/**
 * globaltasks.spec.ts — Global Tasks & Completed History
 *
 * 11 tests covering: active task listing, completed tasks filtered out,
 * project association per task, filter controls, and the
 * /tarefasconcluidas history page (including no horizontal scroll).
 */

test.describe('Global Tasks — /globaltasks', () => {
  test.beforeEach(async ({ page }) => {
    await loginWithMock(page, '/globaltasks')
  })

  // GT-01
  test('page heading is visible', async ({ page }) => {
    await expect(page.getByRole('heading')).toBeVisible()
  })

  // GT-02
  test('tasks from multiple projects are listed', async ({ page }) => {
    // Mock has tasks for proj-1 and proj-2
    await expect(page.getByText('Memorial descritivo')).toBeVisible()
    await expect(page.getByText('Projeto executivo')).toBeVisible()
  })

  // GT-03
  test('completed tasks are filtered out of the active list', async ({ page }) => {
    // task-1 "Levantamento arquitetônico" has status='concluido' — must NOT appear
    await expect(page.getByText('Levantamento arquitetônico')).not.toBeVisible()
  })

  // GT-04
  test('project name is shown alongside each task', async ({ page }) => {
    await expect(page.getByText('Residência Alto de Pinheiros')).toBeVisible()
  })

  // GT-05
  test('project filter control is available', async ({ page }) => {
    const filter = page.locator('select, [role="combobox"], [aria-label*="projeto"]')
    await expect(filter.first()).toBeVisible()
  })

  // GT-06
  test('priority filter control is available', async ({ page }) => {
    const filter = page.locator('select, [role="combobox"], [aria-label*="prioridade"]')
    await expect(filter.first()).toBeVisible()
  })

  // GT-07
  test('task status columns are identifiable', async ({ page }) => {
    const statuses = ['A Fazer', 'Em Andamento', 'Bloqueado']
    for (const status of statuses) {
      const el = page.getByText(status)
      const count = await el.count()
      expect(count, `Expected "${status}" to appear at least once`).toBeGreaterThan(0)
    }
  })

  // GT-08
  test('navigating to /globaltasks does not crash the page', async ({ page }) => {
    await expect(page).toHaveURL('/globaltasks')
    await expect(page.locator('[class*="error"], [role="alert"]')).not.toBeVisible()
  })
})

test.describe('Global Tasks — /tarefasconcluidas', () => {
  test.beforeEach(async ({ page }) => {
    await loginWithMock(page, '/tarefasconcluidas')
  })

  // GT-09
  test('completed tasks page renders correctly', async ({ page }) => {
    await expect(page.getByRole('heading')).toBeVisible()
  })

  // GT-10
  test('completed task from mock appears in history', async ({ page }) => {
    await expect(page.getByText('Levantamento arquitetônico')).toBeVisible()
  })

  // GT-11
  test('page has no horizontal scroll', async ({ page }) => {
    const bodyWidth   = await page.evaluate(() => document.body.scrollWidth)
    const windowWidth = await page.evaluate(() => window.innerWidth)
    expect(bodyWidth).toBeLessThanOrEqual(windowWidth + 1) // +1px tolerance
  })
})
