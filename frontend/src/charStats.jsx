import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import characterNames from './data/char_id.json';

const API_BASE_URL = 'http://localhost:5001/api/stats';
const CHART_HEIGHT = 600;

const METRICS = {
  pickRate: {
    label: 'Pick Rate',
    color: '#0d6efd',
    domain: [0, 'auto'],
  },
  winRate: {
    label: 'Win Rate',
    color: '#198754',
    domain: [
      (dataMin) => Math.max(0, Math.floor(dataMin) - 2),
      (dataMax) => Math.min(100, Math.ceil(dataMax) + 2),
    ],
  },
};

function CharacterStats() {
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [metric, setMetric] = useState('pickRate');

  useEffect(() => {
    fetch(`${API_BASE_URL}/characters`)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Request failed with status ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        setStats(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <p>Loading character stats...</p>;
  }

  if (error) {
    return <p className="text-danger">Error loading stats: {error}</p>;
  }

  if (stats.length === 0) {
    return <p>No stats available yet.</p>;
  }

  const active = METRICS[metric];

  const chartData = [...stats]
    .sort((a, b) => b[metric] - a[metric])
    .map((stat) => ({
      name: characterNames[stat.charID] ?? `#${stat.charID}`,
      value: stat[metric],
    }));

  return (
    <div className="container-fluid mt-4 px-4">
      <h1 className="mb-3">Character Stats</h1>

      <ul className="nav nav-tabs mb-3">
        {Object.entries(METRICS).map(([key, { label }]) => (
          <li className="nav-item" key={key}>
            <button
              type="button"
              className={`nav-link ${metric === key ? 'active' : ''}`}
              onClick={() => setMetric(key)}
            >
              {label}
            </button>
          </li>
        ))}
      </ul>

      <div className="mb-5" style={{ width: '100%', height: CHART_HEIGHT }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="name"
              interval={0}
              angle={-60}
              textAnchor="end"
              height={110}
              tick={{ fontSize: 16 }}
            />
            <YAxis unit="%" domain={active.domain} />
            <Tooltip formatter={(value) => [`${value}%`, active.label]} />
            <Bar dataKey="value" fill={active.color} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <table className="table table-striped table-hover">
        <thead>
          <tr>
            <th>Character</th>
            <th>Pick Rate</th>
            <th>Win Rate</th>
            <th>Total Picks</th>
          </tr>
        </thead>
        <tbody>
          {stats.map((stat) => (
            <tr key={stat.charID}>
              <td>{characterNames[stat.charID] ?? stat.charID}</td>
              <td>{stat.pickRate}%</td>
              <td>{stat.winRate}%</td>
              <td>{stat.totalPicks}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default CharacterStats;