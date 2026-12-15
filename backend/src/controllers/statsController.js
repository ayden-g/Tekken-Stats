import Match from '../models/match.js';


export const getCharStats = async (req, res) => {
  try {
    const totalMatches = await Match.countDocuments();

    if (totalMatches === 0) {
      return res.json([]);
    }

    const stats = await Match.aggregate([
      {
        $project: {
          appearances: [
            { charID: '$p1.charID', won: { $eq: ['$winner', 1] } },
            { charID: '$p2.charID', won: { $eq: ['$winner', 2] } },
          ],
        },
      },
      { $unwind: '$appearances' },
      {
        $group: {
          _id: '$appearances.charID',
          totalPicks: { $sum: 1 },
          totalWins: {
            $sum: { $cond: ['$appearances.won', 1, 0] },
          },
        },
      },
      {
        $project: {
          _id: 0,
          charID: '$_id',
          totalPicks: 1,
          totalWins: 1,
          winRate: {
            $round: [
              { $multiply: [{ $divide: ['$totalWins', '$totalPicks'] }, 100] },
              2,
            ],
          },
          pickRate: {
            $round: [
              {
                $multiply: [
                  { $divide: ['$totalPicks', totalMatches * 2] },
                  100,
                ],
              },
              2,
            ],
          },
        },
      },
      { $sort: { totalPicks: -1 } },
    ]);

    res.json(stats);
  } catch (error) {
    console.error('Error computing character stats:', error);
    res.status(500).json({ message: 'Failed to compute character stats' });
  }
};