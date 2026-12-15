import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom'
import MatchList from './MatchList'
import CharacterStats from './charStats'
import PlayerProfile from './playerProfile'


function App() {
  return (
    <BrowserRouter>
      <nav className="navbar navbar-expand navbar-dark bg-dark px-4">
        <span className="navbar-brand">Tekken Analytics</span>
        <div className="navbar-nav">
          <NavLink to="/matches" className="nav-link">Recent Matches</NavLink>
          <NavLink to="/stats" className="nav-link">Character Stats</NavLink>
        </div>
      </nav>

      <Routes>
        <Route path="/" element={<Navigate to="/matches" replace />} />
        <Route path="/matches" element={<MatchList />} />
        <Route path="/stats" element={<CharacterStats />} />
        <Route path="*" element={<p className="container mt-4">Page not found</p>} />
        <Route path="/player/:playerID" element={<PlayerProfile />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App