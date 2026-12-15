# Tekken 8 Ranked Analytics

> Full-stack (MERN) analytics for global Tekken 8 ranked matches
> replays ingested into MongoDB, an Express API serves them, and a React frontend app display transformed data
> Unique player match history, character statistics, and player profile analytics.

## Features

**Recent matches:** Table of most recently played ranked matches
![RecentMatches chart](screenshots/RecentMatches.png)

**Character stats:** Individual character analytics, pick-rate, win-rate, ect.
![CharacterStats chart](screenshots/CharacterStats.png)

**Player profiles:** Individual player statistics, their ranked matches played, what character they were playing, if they won or lost
![PlayerProfile chart](screenshots/PlayerProfile.png)

## Tech stack - MERN - MongoDB, Express, React, Node.js

| Layer     | Tools                                   |
|-----------|-----------------------------------------|
| Frontend  | React, Vite, Bootstrap, Recharts        |
| Backend   | Node.js, Express, Mongoose              |
| Database  | MongoDB Atlas                           |
| Pipeline  | Python, requests, pymongo               |

## Architecture

```
WavuWavu API -> Python pipeline -> MongoDB Atlas -> Express API -> React app
```

Raw match json data is requested through WavuWank (Tekken replay database) endpoint: 
```json
  {
    "battle_at": 1789013636,
    "battle_id": "95725C9EA99042E3B3D79B54D3A45DB2",
    "battle_type": 2,
    "game_version": 30202,
    "p1_area_id": 0,
    "p1_chara_id": 12,
    "p1_lang": "en",
    "p1_name": "tinolang_lamok",
    "p1_polaris_id": "33fj98E4BmMQ",
    "p1_power": 355659,
    "p1_rank": 29,
    "p1_rating_before": 1465,
    "p1_rating_change": 9,
    "p1_region_id": 0,
    "p1_rounds": 3,
    "p1_user_id": 807733241001234616,
    "p2_area_id": 0,
    "p2_chara_id": 9,
    "p2_lang": "en",
    "p2_name": "Sania Giva",
    "p2_polaris_id": "2QN4dGH2gmLd",
    "p2_power": 254852,
    "p2_rank": 28,
    "p2_rating_before": 1404,
    "p2_rating_change": -9,
    "p2_region_id": 0,
    "p2_rounds": 0,
    "p2_user_id": 826035260504084747,
    "stage_id": 500,
    "winner": 1
  }
```
Raw json data is grouped into two separate JavaScript schemas:

```javascript
const playerSideSchema = new mongoose.Schema(
  {
    playerID: { type: String, required: true, index: true },
    polarisID: { type: String, required: true },
    username: { type: String, required: true },
    charID: { type: Number, required: true },
    areaID: { type: Number, required: true },
    regionID: { type: Number, required: true },
    language: { type: String },
    prowess: { type: Number },
    rank: { type: Number, required: true },
    ratingBef: { type: Number, required: true },
    ratingDelta: { type: Number, required: true },
    rounds: { type: Number, required: true },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    _id: { type: String },
    matchAt: { type: Number, required: true, index: true },
    matchType: { type: Number, required: true },
    gameVersion: { type: Number, required: true },
    stageID: { type: Number, required: true },
    winner: { type: Number, required: true, enum: [1, 2] },
    p1: { type: playerSideSchema, required: true },
    p2: { type: playerSideSchema, required: true },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);
```
The pipeline reshapes each replay into a nested document, with p1 and p2 objects, and stores it in MongoDB, using battle_id as _id to prevent duplicates.

## Testing

Tests are layered by risk: fast unit tests on the data, integration tests on
the API logic, component tests on the UI, and a small end-to-end suite.

| Layer | Tool | What it verifies |
|-------|------|------------------|
| Data pipeline - unit | pytest | Raw WavuWavu replays transform into the correct schema, with exact string player IDs and correct rating changes |
| Express API - integration | Vitest, supertest | Routes, controllers and MongoDB queries return correct matches, character pick/win rates and player profiles |
| React UI - component | Vitest, Testing Library | Each page renders its loading, error, empty and data states, and links go to the right profile |
| Full stack - end-to-end | Playwright | A real browser navigates matches, player profiles and character stats against live data |

Regression tests center on bugs found during development, such as 64-bit player
IDs losing precision in JavaScript and being lost on the frontend display.

## Future Work

Current build is currently run locally only, and is updated until the release of Bob. 

Page Improvements:
- Current application uses default Vite templates and layouts. Future work includes incorporating custom React elements to better utilize and display transformed replay data, updated and improved webpage layout, implementation of an interactive and responsive GUI
- Incorporate Tekken character portraits in displayed data

Application Improvements:
- Permanent/Semi-permanent deployment of the application
- Access and display the entirety of ranked matches played in the previous month, the current application takes a sample of all games played, a months worth would be millions of matches.

## Setting Up

### Load match data (Current included locally)

The pipeline downloads recent ranked replays from the WavuWavu API (about one request
per second), transforms them and inserts them into MongoDB. Re-running it is safe,
because duplicate matches are skipped.

```bash
cd backend/data-pipeline
python replay_request.py
```

To pull more history, increase the number of windows in `replay_request.py`.
Each window covers about 700 seconds of replays.

### Start the app

```bash
# from the project root
npm run dev
```

| Service | URL |
|---------|-----|
| React frontend | http://localhost:5173 |
| Express API | http://localhost:5001/api/matches/recent |





