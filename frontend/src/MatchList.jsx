import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react';
import rankNames from './data/rank_id.json'

const API_BASE_URL = 'http://localhost:5001/api/matches';

function MatchList() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch(`${API_BASE_URL}/recent`)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Request failed with status ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        setMatches(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <p>Loading matches...</p>;
  }

  if (error) {
    return <p className="text-danger">Error loading matches: {error}</p>;
  }

  if (matches.length === 0) {
    return <p>No matches found.</p>;
  }

  return (
    <div className="container mt-4">
      <h1 className="mb-3">Recent Ranked Matches</h1>
      <table className="table table-striped table-hover">
        <thead>
          <tr>
            <th>Player 1</th>
            <th>Rank</th>
            <th>Player 2</th>
            <th>Rank</th>
            <th>Winner</th>
          </tr>
        </thead>
        <tbody>
          {matches.map((match) => (
            <tr key={match._id}>
              <td><Link to={`/player/${match.p1.playerID}`}>{match.p1.username}</Link></td>
              <td>{rankNames[match.p1.rank] ?? match.p1.rank}</td>
              <td><Link to={`/player/${match.p2.playerID}`}>{match.p2.username}</Link></td>
              <td>{rankNames[match.p2.rank] ?? match.p2.rank}</td>
              <td>{match.winner === 1 ? match.p1.username : match.p2.username}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default MatchList;
