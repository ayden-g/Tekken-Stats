import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import App from './App'
import { mockFetch } from './test/mockFetch'

const routes = {
  '/api/matches/recent': { body: [] },
  '/api/stats/characters': {
    body: [{ charID: 4, totalPicks: 10, totalWins: 5, winRate: 50, pickRate: 25 }],
  },
}

function renderAt(path) {
  window.history.pushState({}, '', path)
  return render(<App />)
}

describe('App routing', () => {
  beforeEach(() => {
    mockFetch(routes)
  })

  it('redirects / to the recent matches page', async () => {
    renderAt('/')
    expect(await screen.findByText('No matches found.')).toBeInTheDocument()
    expect(window.location.pathname).toBe('/matches')
  })

  it('shows character stats at /stats', async () => {
    renderAt('/stats')
    expect(await screen.findByRole('heading', { name: 'Character Stats' })).toBeInTheDocument()
  })

  it('navigates between pages with the navbar and updates the URL', async () => {
    renderAt('/matches')
    await screen.findByText('No matches found.')

    await userEvent.click(screen.getByRole('link', { name: 'Character Stats' }))
    expect(await screen.findByRole('heading', { name: 'Character Stats' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/stats')

    await userEvent.click(screen.getByRole('link', { name: 'Recent Matches' }))
    expect(await screen.findByText('No matches found.')).toBeInTheDocument()
    expect(window.location.pathname).toBe('/matches')
  })

  it('marks the current page link as active', async () => {
    renderAt('/stats')
    await screen.findByRole('heading', { name: 'Character Stats' })
    expect(screen.getByRole('link', { name: 'Character Stats' })).toHaveClass('active')
    expect(screen.getByRole('link', { name: 'Recent Matches' })).not.toHaveClass('active')
  })

  it('shows a not-found message for an unknown URL', () => {
    renderAt('/nope')
    expect(screen.getByText('Page not found')).toBeInTheDocument()
  })
})