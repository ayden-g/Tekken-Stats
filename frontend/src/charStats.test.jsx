import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import CharacterStats from './charStats'
import { mockFetch } from './test/mockFetch'

const stats = [
  { charID: 4, totalPicks: 200, totalWins: 110, winRate: 55, pickRate: 12.5 },
  { charID: 9, totalPicks: 100, totalWins: 45, winRate: 45, pickRate: 6.25 },
  { charID: 99, totalPicks: 10, totalWins: 5, winRate: 50, pickRate: 0.6 },
]

describe('CharacterStats', () => {
  it('shows a loading message first', () => {
    mockFetch({ '/characters': { body: stats } })
    render(<CharacterStats />)
    expect(screen.getByText('Loading character stats...')).toBeInTheDocument()
  })

  it('fetches the character stats endpoint', async () => {
    const fetchMock = mockFetch({ '/characters': { body: stats } })
    render(<CharacterStats />)
    await screen.findByRole('heading', { name: 'Character Stats' })
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:5001/api/stats/characters')
  })

  it('shows one table row per character with names and percentages', async () => {
    mockFetch({ '/characters': { body: stats } })
    render(<CharacterStats />)
    await screen.findByRole('heading', { name: 'Character Stats' })

    const rows = screen.getAllByRole('row').slice(1)
    expect(rows).toHaveLength(3)
    expect(rows[0]).toHaveTextContent('Hwoarang')
    expect(rows[0]).toHaveTextContent('12.5%')
    expect(rows[0]).toHaveTextContent('55%')
    expect(rows[0]).toHaveTextContent('200')
    expect(rows[1]).toHaveTextContent('Steve')
  })

  it('shows the raw ID when a character has no name', async () => {
    mockFetch({ '/characters': { body: stats } })
    render(<CharacterStats />)
    await screen.findByRole('heading', { name: 'Character Stats' })
    expect(screen.getAllByRole('row')[3]).toHaveTextContent('99')
  })

  it('starts on the Pick Rate tab and switches to Win Rate', async () => {
    mockFetch({ '/characters': { body: stats } })
    render(<CharacterStats />)
    await screen.findByRole('heading', { name: 'Character Stats' })

    const pick = screen.getByRole('button', { name: 'Pick Rate' })
    const win = screen.getByRole('button', { name: 'Win Rate' })
    expect(pick).toHaveClass('active')
    expect(win).not.toHaveClass('active')

    await userEvent.click(win)

    expect(win).toHaveClass('active')
    expect(pick).not.toHaveClass('active')
  })

  it('says so when there are no stats yet', async () => {
    mockFetch({ '/characters': { body: [] } })
    render(<CharacterStats />)
    expect(await screen.findByText('No stats available yet.')).toBeInTheDocument()
  })

  it('shows an error when the server returns a failure', async () => {
    mockFetch({ '/characters': { status: 500, body: {} } })
    render(<CharacterStats />)
    expect(
      await screen.findByText(/Error loading stats: Request failed with status 500/)
    ).toBeInTheDocument()
  })
})