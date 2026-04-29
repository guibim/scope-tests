import { test, expect } from '@playwright/test'
import { loginWithMock, setupUnauthenticatedState } from './helpers/auth'

/**
 * smoke.spec.ts — P0 Critical Tests
 *
 * 7 tests · target runtime < 2 minutes
 * These run before every deploy as a gate check.
 * A single failure here should block the pipeline.
 */

test.describe('Smoke — P0 Critical', () => {
  // SM-01
  test('login page renders correctly', async ({ page }) => {
    await page.goto('/login')
    await expect(page.locator('input[type="email"]')).toBeVisible()
    await expect(page.locator('#password')).toBeVisible()
    await expect(page.getByRole('button', { name: /entrar/i })).toBeVisible()
    await expect(page.getByText(/scope/i)).toBeVisible()
  })

  // SM-02
  test('mock login redirects to dashboard', async ({ page }) => {
    await loginWithMock(page, '/')
    await expect(page).toHaveURL('/')
    await expect(page.getByText(/scope/i)).toBeVisible()
  })

  // SM-03
  test('unauthenticated access to / redirects to /login', async ({ page }) => {
    await setupUnauthenticatedState(page)
    await page.goto('/')
    await expect(page).toHaveURL(/\/login/, { timeout: 10_000 })
  })

  // SM-04
  test('dashboard lists active projects', async ({ page }) => {
    await loginWithMock(page, '/')
    await expect(page.getByText('Residência Alto de Pinheiros')).toBeVisible()
    await expect(page.getByText('Escritório Jardins')).toBeVisible()
  })

  // SM-05
  test('project page renders kanban board', async ({ page }) => {
    await loginWithMock(page, '/projeto/proj-1')
    await expect(page.getByText('A Fazer')).toBeVisible()
    await expect(page.getByText('Em Andamento')).toBeVisible()
    await expect(page.getByText('Concluído')).toBeVisible()
  })

  // SM-06
  test('/leads renders lead list', async ({ page }) => {
    await loginWithMock(page, '/leads')
    await expect(page.getByText('Construtora ABC')).toBeVisible()
    await expect(page.getByText('João Arquiteto')).toBeVisible()
  })

  // SM-07
  test('/orcamentos renders budget list', async ({ page }) => {
    await loginWithMock(page, '/orcamentos')
    await expect(page.getByText(/202604/)).toBeVisible()
  })
})
