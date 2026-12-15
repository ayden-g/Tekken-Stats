import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts'
import characterNames from './data/char_id.json'
import rankNames from './data/rank_id.json'

const charName = (id) => characterNames[id] ?? `Unknown (${id})`
const rankName = (id) => rankNames[id] ?? id

function PlayerProfileInner({ playerID }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetch(`http://localhost:5001/api/matches/player/${playerID}/profile`)
      .then((res) => {
        if (!res.ok) {
          throw new Error(res.status === 404 ? 'Player not found' : 'Request failed')
        }
        return res.json()
      })
      .then(setData)
      .catch((err) => setError(err.message))
  }, [playerID])

  if (error) return <p className="container mt-4 text-danger">{error}</p>
  if (!data) return <p className="container mt-4">Loading...</p>

  const { summary, current, games, characters } = data
  const history = [...games].reverse().map((g, i) => ({ game: i + 1, rating: g.ratingAft }))

  return (
    <div className="container-fluid mt-4 px-4">
      <h2>{data.username}</h2>
      <p className="text-muted">
        {rankName(current.rank)} · {current.rating} rating
      </p>

      <div className="row mb-4">
        <div className="col">
          <strong>{summary.games}</strong> games
        </div>
        <div className="col">
          <strong>{summary.winRate.toFixed(1)}%</strong> win rate
        </div>
        <div className="col text-success">
          avg win <strong>+{summary.avgGain.toFixed(1)}</strong>
        </div>
        <div className="col text-danger">
          avg loss <strong>{summary.avgLoss.toFixed(1)}</strong>
        </div>
      </div>

      <h5>Rating over recent games</h5>
      <div style={{ height: 300 }}>
        <ResponsiveContainer>
          <LineChart data={history}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="game" />
            <YAxis domain={['auto', 'auto']} />
            <Tooltip />
            <Line type="monotone" dataKey="rating" stroke="#0d6efd" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <h5 className="mt-4">Characters played</h5>
      <ul>
        {characters.map((c) => (
          <li key={c.charID}>
            {charName(c.charID)}: {c.games} games, {((c.wins / c.games) * 100).toFixed(0)}% wins
          </li>
        ))}
      </ul>

      <h5 className="mt-4">Recent matches</h5>
      <table className="table table-striped">
        <thead>
          <tr>
            <th>Date</th>
            <th>Result</th>
            <th>Character</th>
            <th>Opponent</th>
            <th>Opp. character</th>
            <th>Rating</th>
          </tr>
        </thead>
        <tbody>
          {games.map((g) => (
            <tr key={g.matchID}>
              <td>{new Date(g.matchAt * 1000).toLocaleString()}</td>
              <td className={g.won ? 'text-success' : 'text-danger'}>
                {g.won ? 'Win' : 'Loss'}
              </td>
              <td>{charName(g.charID)}</td>
              <td>
                <Link to={`/player/${g.opponent.playerID}`}>{g.opponent.username}</Link>
              </td>
              <td>{charName(g.opponent.charID)}</td>
              <td>
                {g.ratingBef} → {g.ratingAft}{' '}
                <span className={g.ratingDelta >= 0 ? 'text-success' : 'text-danger'}>
                  ({g.ratingDelta >= 0 ? '+' : ''}
                  {g.ratingDelta})
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function PlayerProfile() {
  const { playerID } = useParams()
  return <PlayerProfileInner key={playerID} playerID={playerID} />
}