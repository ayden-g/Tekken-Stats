import Match from '../models/match.js';

// GET /api/matches/recent
// Returns the most recent matches, newest first.
export const getRecentMatches = async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 20, 100);

    const matches = await Match.find().sort({ matchAt: -1 }).limit(limit);

    res.json(matches);
  } catch (error) {
    console.error('Error fetching recent matches:', error);
    res.status(500).json({ message: 'Failed to fetch recent matches' });
  }
};

// GET /api/matches/player/:playerID
// Returns matches involving a specific player (as p1 or p2).
// playerID stays a STRING: IDs are larger than JavaScript can hold exactly as a number.
export const getMatchesByPlayer = async (req, res) => {
  try {
    const { playerID } = req.params;
    const limit = Math.min(Number(req.query.limit) || 20, 100);

    const matches = await Match.find({
      $or: [{ 'p1.playerID': playerID }, { 'p2.playerID': playerID }],
    })
      .sort({ matchAt: -1 })
      .limit(limit);

    res.json(matches);
  } catch (error) {
    console.error('Error fetching matches for player:', error);
    res.status(500).json({ message: 'Failed to fetch matches for player' });
  }
};

// GET /api/matches/player/:playerID/profile
// Summary, character usage and recent games from the player's point of view.
export const getPlayerProfile = async (req, res) => {
  try {
    const { playerID } = req.params;
    const limit = Math.min(parseInt(req.query.limit) || 100, 300);

    const matches = await Match.find({
      $or: [{ 'p1.playerID': playerID }, { 'p2.playerID': playerID }],
    })
      .sort({ matchAt: -1 })
      .limit(limit)
      .lean();

    if (!matches.length) {
      return res.status(404).json({ error: 'Player not found' });
    }

    const games = matches.map((m) => {
      const side = m.p1.playerID === playerID ? 1 : 2;
      const me = side === 1 ? m.p1 : m.p2;
      const opp = side === 1 ? m.p2 : m.p1;
      return {
        matchID: m._id,
        matchAt: m.matchAt,
        won: m.winner === side,
        charID: me.charID,
        rank: me.rank,
        username: me.username,
        ratingBef: me.ratingBef,
        ratingDelta: me.ratingDelta,
        ratingAft: me.ratingBef + me.ratingDelta,
        opponent: {
          playerID: opp.playerID,
          username: opp.username,
          charID: opp.charID,
          rank: opp.rank,
        },
      };
    });

    const wins = games.filter((g) => g.won);
    const losses = games.filter((g) => !g.won);
    const avg = (arr) =>
      arr.length ? arr.reduce((s, g) => s + g.ratingDelta, 0) / arr.length : 0;

    const charUsage = {};
    for (const g of games) {
      charUsage[g.charID] ??= { charID: g.charID, games: 0, wins: 0 };
      charUsage[g.charID].games += 1;
      if (g.won) charUsage[g.charID].wins += 1;
    }

    res.json({
      playerID,
      username: games[0].username,
      current: { rank: games[0].rank, rating: games[0].ratingAft },
      summary: {
        games: games.length,
        wins: wins.length,
        losses: losses.length,
        winRate: (wins.length / games.length) * 100,
        avgGain: avg(wins),
        avgLoss: avg(losses),
      },
      characters: Object.values(charUsage).sort((a, b) => b.games - a.games),
      games, // newest first
    });
  } catch (error) {
    console.error('Error building player profile:', error);
    res.status(500).json({ message: 'Failed to build player profile' });
  }
};