import { test, expect } from '@playwright/test'

const API = 'http://localhost:5001/api'

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw new Error(`Page error: ${error.message}`)
  })
  page.on('response', (response) => {
    if (response.url().startsWith(API) && response.status() >= 400) {
      throw new Error(`API ${response.status()}: ${response.url()}`)
    }
  })
})

test.describe('API', () => {
  test('recent matches return player IDs as exact strings', async ({ request }) => {
    const res = await request.get(`${API}/matches/recent?limit=1`)
    expect(res.ok()).toBeTruthy()
    const [match] = await res.json()
    expect(match, 'the database has no matches: run the data pipeline first').toBeTruthy()
    expect(typeof match.p1.playerID).toBe('string')
    expect(typeof match.p2.playerID).toBe('string')
  })

  test('character stats return rows', async ({ request }) => {
    const res = await request.get(`${API}/stats/characters`)
    expect(res.ok()).toBeTruthy()
    expect((await res.json()).length).toBeGreaterThan(0)
  })
})

test.describe('Recent matches page', () => {
  test('loads real matches and redirects / to /matches', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/matches$/)
    await expect(page.getByRole('heading', { name: 'Recent Ranked Matches' })).toBeVisible()
    await expect(page.locator('tbody tr').first()).toBeVisible()
  })
})

test.describe('Player profile', () => {
  test('clicking a player name opens a profile with real data', async ({ page }) => {
    await page.goto('/matches')
    const firstLink = page.locator('tbody tr').first().getByRole('link').first()
    const name = (await firstLink.textContent()).trim()
    const href = await firstLink.getAttribute('href')

    const profileResponse = page.waitForResponse((r) => r.url().includes('/profile'))
    await firstLink.click()

    await expect(page).toHaveURL(new RegExp(`${href}$`))
    expect((await profileResponse).status()).toBe(200)
    await expect(page.getByRole('heading', { level: 2, name })).toBeVisible()
    await expect(page.getByText('win rate')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Recent matches' })).toBeVisible()
    await expect(page.locator('tbody tr').first()).toBeVisible()
  })

  test('an opponent link loads a different profile', async ({ page }) => {
    await page.goto('/matches')
    await page.locator('tbody tr').first().getByRole('link').first().click()
    await expect(page.getByText('win rate')).toBeVisible()

    const before = page.url()
    const opponent = page.locator('tbody tr').first().getByRole('link').first()
    const opponentName = (await opponent.textContent()).trim()
    await opponent.click()

    await expect(page).not.toHaveURL(before)
    await expect(page.getByRole('heading', { level: 2, name: opponentName })).toBeVisible()
  })

  test('an unknown player shows "Player not found"', async ({ page }) => {
    page.removeAllListeners('response')
    await page.goto('/player/1')
    await expect(page.getByText('Player not found')).toBeVisible()
  })
})

test.describe('Character stats page', () => {
  test('shows the chart and table, and the tabs switch', async ({ page }) => {
    await page.goto('/matches')
    await page.getByRole('link', { name: 'Character Stats' }).click()
    await expect(page).toHaveURL(/\/stats$/)
    await expect(page.getByRole('heading', { name: 'Character Stats' })).toBeVisible()
    await expect(page.locator('tbody tr').first()).toBeVisible()

    const winTab = page.getByRole('button', { name: 'Win Rate' })
    await winTab.click()
    await expect(winTab).toHaveClass(/active/)
    await expect(page.getByRole('button', { name: 'Pick Rate' })).not.toHaveClass(/active/)
  })
})