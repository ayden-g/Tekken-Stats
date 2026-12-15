import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import MatchList from './MatchList'
import { mockFetch } from './test/mockFetch'

const matches = [
  {
    _id: 'M1', winner: 1,
    p1: { playerID: '315364220616210416', username: 'Alice', rank: 28 },
    p2: { playerID: '337657231122031106', username: 'Bob', rank: 30 },
  },
  {
    _id: 'M2', winner: 2,
    p1: { playerID: '111', username: 'Carl', rank: 20 },
    p2: { playerID: '222', username: 'Dana', rank: 21 },
  },
]

const renderList = () =>
  render(
    <MemoryRouter>
      <MatchList />
    </MemoryRouter>
  )

describe('MatchList', () => {
  it('shows a loading message first', () => {
    mockFetch({ '/recent': { body: matches } })
    renderList()
    expect(screen.getByText('Loading matches...')).toBeInTheDocument()
  })

  it('fetches the recent matches endpoint', async () => {
    const fetchMock = mockFetch({ '/recent': { body: matches } })
    renderList()
    await screen.findByText('Recent Ranked Matches')
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:5001/api/matches/recent')
  })

  it('renders one row per match', async () => {
    mockFetch({ '/recent': { body: matches } })
    renderList()
    await screen.findByText('Recent Ranked Matches')
    expect(screen.getAllByRole('row')).toHaveLength(3) // header + 2 matches
  })

  it('shows the winner of each match', async () => {
    mockFetch({ '/recent': { body: matches } })
    renderList()
    await screen.findByText('Recent Ranked Matches')
    const [, first, second] = screen.getAllByRole('row')
    expect(first.lastElementChild).toHaveTextContent('Alice') // winner: 1 -> p1
    expect(second.lastElementChild).toHaveTextContent('Dana') // winner: 2 -> p2
  })

  it('links player names to their profile with the exact ID', async () => {
    mockFetch({ '/recent': { body: matches } })
    renderList()
    const alice = await screen.findByRole('link', { name: 'Alice' })
    expect(alice).toHaveAttribute('href', '/player/315364220616210416')
    expect(screen.getByRole('link', { name: 'Bob' })).toHaveAttribute(
      'href',
      '/player/337657231122031106'
    )
  })

  it('says so when there are no matches', async () => {
    mockFetch({ '/recent': { body: [] } })
    renderList()
    expect(await screen.findByText('No matches found.')).toBeInTheDocument()
  })

  it('shows an error when the server returns a failure', async () => {
    mockFetch({ '/recent': { status: 500, body: {} } })
    renderList()
    expect(
      await screen.findByText(/Error loading matches: Request failed with status 500/)
    ).toBeInTheDocument()
  })

  it('shows an error when the server cannot be reached', async () => {
    mockFetch({ '/recent': new Error('Failed to fetch') })
    renderList()
    expect(await screen.findByText(/Failed to fetch/)).toBeInTheDocument()
  })
})