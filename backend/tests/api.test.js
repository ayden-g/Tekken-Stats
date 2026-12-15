import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app from '../src/app.js';
import Match from '../src/models/match.js';

// Real IDs from the data. Both are larger than JavaScript can hold exactly as a number.
const ALICE = '315364220616210416';
const BOB = '337657231122031106';
const CARL = '111111111111111111';

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

afterEach(async () => {
  await Match.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod?.stop();
});

let counter = 0;
function player(overrides = {}) {
  return {
    playerID: ALICE,
    polarisID: 'polaris',
    username: 'Alice',
    charID: 4,
    areaID: 3,
    regionID: 3,
    language: 'en',
    prowess: 1000,
    rank: 28,
    ratingBef: 1700,
    ratingDelta: 10,
    rounds: 3,
    ...overrides,
  };
}

function makeMatch({ p1 = {}, p2 = {}, ...rest } = {}) {
  counter += 1;
  return {
    _id: `MATCH${counter}`,
    matchAt: 1000 + counter,
    matchType: 2,
    gameVersion: 30202,
    stageID: 1200,
    winner: 1,
    p1: player(p1),
    p2: player({ playerID: BOB, username: 'Bob', charID: 9, ratingDelta: -8, rounds: 1, ...p2 }),
    ...rest,
  };
}

describe('GET /api/matches/recent', () => {
  it('returns an empty array when there are no matches', async () => {
    const res = await request(app).get('/api/matches/recent');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns matches newest first', async () => {
    await Match.insertMany([
      makeMatch({ matchAt: 100 }),
      makeMatch({ matchAt: 300 }),
      makeMatch({ matchAt: 200 }),
    ]);
    const res = await request(app).get('/api/matches/recent');
    expect(res.body.map((m) => m.matchAt)).toEqual([300, 200, 100]);
  });

  it('respects the limit query', async () => {
    await Match.insertMany([makeMatch(), makeMatch(), makeMatch()]);
    const res = await request(app).get('/api/matches/recent?limit=2');
    expect(res.body).toHaveLength(2);
  });

  it('caps the limit at 100', async () => {
    await Match.insertMany(Array.from({ length: 105 }, () => makeMatch()));
    const res = await request(app).get('/api/matches/recent?limit=500');
    expect(res.body).toHaveLength(100);
  });

  it('keeps player IDs as exact strings', async () => {
    await Match.insertMany([makeMatch()]);
    const res = await request(app).get('/api/matches/recent');
    expect(res.body[0].p1.playerID).toBe(ALICE);
    expect(res.body[0].p2.playerID).toBe(BOB);
  });
});

describe('GET /api/matches/player/:playerID', () => {
  it('finds a player whether they are p1 or p2', async () => {
    await Match.insertMany([
      makeMatch(), // Alice is p1
      makeMatch({ p1: { playerID: BOB, username: 'Bob' }, p2: { playerID: ALICE, username: 'Alice' } }),
      makeMatch({ p1: { playerID: CARL, username: 'Carl' } }),
    ]);
    const res = await request(app).get(`/api/matches/player/${ALICE}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });

  it('matches the exact ID, not a rounded neighbour', async () => {
    await Match.insertMany([makeMatch()]);
    const res = await request(app).get('/api/matches/player/315364220616210400');
    expect(res.body).toEqual([]);
  });

  it('returns an empty array for an unknown player', async () => {
    const res = await request(app).get('/api/matches/player/999');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe('GET /api/matches/player/:playerID/profile', () => {
  it('returns 404 for an unknown player', async () => {
    const res = await request(app).get('/api/matches/player/999/profile');
    expect(res.status).toBe(404);
  });

  it('finds a player with a very large ID', async () => {
    await Match.insertMany([makeMatch()]);
    const res = await request(app).get(`/api/matches/player/${ALICE}/profile`);
    expect(res.status).toBe(200);
    expect(res.body.playerID).toBe(ALICE);
    expect(res.body.username).toBe('Alice');
  });

  it('reads each game from the player’s own side', async () => {
    await Match.insertMany([
      // Alice is p1 and wins (+10)
      makeMatch({ matchAt: 100, winner: 1, p1: { ratingBef: 1700, ratingDelta: 10 } }),
      // Alice is p2 and loses (winner is p1), -8
      makeMatch({
        matchAt: 200,
        winner: 1,
        p1: { playerID: BOB, username: 'Bob', charID: 9 },
        p2: { playerID: ALICE, username: 'Alice', charID: 4, ratingBef: 1710, ratingDelta: -8 },
      }),
    ]);
    const res = await request(app).get(`/api/matches/player/${ALICE}/profile`);
    const { games, summary } = res.body;

    // newest first
    expect(games.map((g) => g.matchAt)).toEqual([200, 100]);
    expect(games[0].won).toBe(false);
    expect(games[1].won).toBe(true);

    // rating after = before + change
    expect(games[0].ratingAft).toBe(1702);
    expect(games[1].ratingAft).toBe(1710);

    // the opponent is the other side
    expect(games[0].opponent.username).toBe('Bob');
    expect(games[1].opponent.username).toBe('Bob');

    expect(summary).toMatchObject({ games: 2, wins: 1, losses: 1, winRate: 50 });
    expect(summary.avgGain).toBe(10);
    expect(summary.avgLoss).toBe(-8);
  });

  it('reports the current rating from the newest game', async () => {
    await Match.insertMany([
      makeMatch({ matchAt: 100, p1: { ratingBef: 1000, ratingDelta: 5, rank: 20 } }),
      makeMatch({ matchAt: 200, p1: { ratingBef: 1500, ratingDelta: 7, rank: 25 } }),
    ]);
    const res = await request(app).get(`/api/matches/player/${ALICE}/profile`);
    expect(res.body.current).toEqual({ rank: 25, rating: 1507 });
  });

  it('counts games and wins per character', async () => {
    await Match.insertMany([
      makeMatch({ p1: { charID: 4 } }),
      makeMatch({ p1: { charID: 4 } }),
      makeMatch({ p1: { charID: 7 }, winner: 2 }),
    ]);
    const res = await request(app).get(`/api/matches/player/${ALICE}/profile`);
    expect(res.body.characters).toEqual([
      { charID: 4, games: 2, wins: 2 },
      { charID: 7, games: 1, wins: 0 },
    ]);
  });

  it('handles a player with only wins (no division by zero)', async () => {
    await Match.insertMany([makeMatch()]);
    const res = await request(app).get(`/api/matches/player/${ALICE}/profile`);
    expect(res.body.summary.losses).toBe(0);
    expect(res.body.summary.avgLoss).toBe(0);
  });
});

describe('GET /api/stats/characters', () => {
  it('returns an empty array when there are no matches', async () => {
    const res = await request(app).get('/api/stats/characters');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('computes pick rate and win rate per character', async () => {
    await Match.insertMany([
      makeMatch({ winner: 1, p1: { charID: 4 }, p2: { charID: 9 } }), // 4 wins
      makeMatch({ winner: 2, p1: { charID: 4 }, p2: { charID: 12 } }), // 12 wins
    ]);
    const res = await request(app).get('/api/stats/characters');
    const byChar = Object.fromEntries(res.body.map((s) => [s.charID, s]));

    // 2 matches = 4 character slots
    expect(byChar[4]).toMatchObject({ totalPicks: 2, totalWins: 1, winRate: 50, pickRate: 50 });
    expect(byChar[9]).toMatchObject({ totalPicks: 1, totalWins: 0, winRate: 0, pickRate: 25 });
    expect(byChar[12]).toMatchObject({ totalPicks: 1, totalWins: 1, winRate: 100, pickRate: 25 });
  });

  it('sorts by most picked first', async () => {
    await Match.insertMany([
      makeMatch({ p1: { charID: 4 }, p2: { charID: 9 } }),
      makeMatch({ p1: { charID: 4 }, p2: { charID: 12 } }),
    ]);
    const res = await request(app).get('/api/stats/characters');
    expect(res.body[0].charID).toBe(4);
  });
});