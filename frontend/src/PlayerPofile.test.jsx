import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route, Link } from 'react-router-dom'

import PlayerProfile from './playerProfile'
import rankNames from './data/rank_id.json'
import { mockFetch } from './test/mockFetch'

const ALICE = '315364220616210416'

const profile = {
  playerID: ALICE,
  username: 'Alice',
  current: { rank: 28, rating: 1702 },
  summary: { games: 2, wins: 1, losses: 1, winRate: 50, avgGain: 10, avgLoss: -8 },
  characters: [{ charID: 4, games: 2, wins: 1 }],
  games: [
    {
      matchID: 'B', matchAt: 1789014400, won: false, charID: 4, rank: 28,
      ratingBef: 1710, ratingDelta: -8, ratingAft: 1702,
      opponent: { playerID: '999', username: 'Bob', charID: 9, rank: 30 },
    },
    {
      matchID: 'A', matchAt: 1789014300, won: true, charID: 4, rank: 28,
      ratingBef: 1700, ratingDelta: 10, ratingAft: 1710,
      opponent: { playerID: '999', username: 'Bob', charID: 9, rank: 30 },
    },
  ],
}

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/player/:playerID" element={<PlayerProfile />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('PlayerProfile', () => {
  it('shows a loading message first', () => {
    mockFetch({ '/profile': { body: profile } })
    renderAt(`/player/${ALICE}`)
    expect(screen.getByText('Loading...')).toBeInTheDocument()
  })

  it('requests the profile with the exact player ID', async () => {
    const fetchMock = mockFetch({ '/profile': { body: profile } })
    renderAt(`/player/${ALICE}`)
    await screen.findByRole('heading', { name: 'Alice' })
    expect(fetchMock).toHaveBeenCalledWith(
      `http://localhost:5001/api/matches/player/${ALICE}/profile`
    )
  })

  it('shows the name, rank name, rating and summary numbers', async () => {
    mockFetch({ '/profile': { body: profile } })
    renderAt(`/player/${ALICE}`)
    expect(await screen.findByRole('heading', { name: 'Alice' })).toBeInTheDocument()
    expect(screen.getByText(new RegExp(`${rankNames[28]} · 1702 rating`))).toBeInTheDocument()
    expect(screen.getByText('50.0%')).toBeInTheDocument()
    expect(screen.getByText('+10.0')).toBeInTheDocument()
    expect(screen.getByText('-8.0')).toBeInTheDocument()
  })

  it('lists each game with its result and rating change', async () => {
    mockFetch({ '/profile': { body: profile } })
    renderAt(`/player/${ALICE}`)
    await screen.findByRole('heading', { name: 'Alice' })

    const rows = screen.getAllByRole('row').slice(1) // skip the header row
    expect(rows).toHaveLength(2)

    expect(within(rows[0]).getByText('Loss')).toBeInTheDocument()
    expect(within(rows[0]).getByText(/1710 → 1702/)).toBeInTheDocument()
    expect(within(rows[0]).getByText('(-8)')).toBeInTheDocument()

    expect(within(rows[1]).getByText('Win')).toBeInTheDocument()
    expect(within(rows[1]).getByText(/1700 → 1710/)).toBeInTheDocument()
    expect(within(rows[1]).getByText('(+10)')).toBeInTheDocument()
  })

  it('links each opponent to their own profile', async () => {
    mockFetch({ '/profile': { body: profile } })
    renderAt(`/player/${ALICE}`)
    const links = await screen.findAllByRole('link', { name: 'Bob' })
    expect(links[0]).toHaveAttribute('href', '/player/999')
  })

  it('falls back to "Unknown (id)" for a character it has no name for', async () => {
    const odd = { ...profile, characters: [{ charID: 999, games: 1, wins: 0 }] }
    mockFetch({ '/profile': { body: odd } })
    renderAt(`/player/${ALICE}`)
    expect(await screen.findByText(/Unknown \(999\)/)).toBeInTheDocument()
  })

  it('shows "Player not found" on a 404', async () => {
    mockFetch({ '/profile': { status: 404, body: { error: 'Player not found' } } })
    renderAt('/player/123')
    expect(await screen.findByText('Player not found')).toBeInTheDocument()
  })

  it('shows an error when the request fails', async () => {
    mockFetch({ '/profile': { status: 500, body: {} } })
    renderAt('/player/123')
    expect(await screen.findByText('Request failed')).toBeInTheDocument()
  })

  it('shows an error when the server cannot be reached', async () => {
    mockFetch({ '/profile': new Error('Failed to fetch') })
    renderAt('/player/123')
    expect(await screen.findByText('Failed to fetch')).toBeInTheDocument()
  })

  it('loads the new player when you click through to an opponent', async () => {
    const bob = { ...profile, playerID: '999', username: 'Bob', games: [] }

    let releaseBob
    const bobResponse = new Promise((resolve) => {
      releaseBob = () => resolve({ ok: true, status: 200, json: async () => bob })
    })
    const fetchMock = vi.fn((url) =>
      String(url).includes('/player/999/')
        ? bobResponse
        : Promise.resolve({ ok: true, status: 200, json: async () => profile })
    )
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter initialEntries={[`/player/${ALICE}`]}>
        <Link to="/player/999">go to Bob</Link>
        <Routes>
          <Route path="/player/:playerID" element={<PlayerProfile />} />
        </Routes>
      </MemoryRouter>
    )
    await screen.findByRole('heading', { name: 'Alice' })

    await userEvent.click(screen.getByText('go to Bob'))

    // While Bob loads, Alice's data must be gone (no stale flash)
    expect(screen.getByText('Loading...')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Alice' })).not.toBeInTheDocument()

    releaseBob()
    expect(await screen.findByRole('heading', { name: 'Bob' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})