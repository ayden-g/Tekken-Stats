import express from 'express';
import {
  getRecentMatches,
  getMatchesByPlayer,
  getPlayerProfile,
} from '../controllers/matchController.js';

const router = express.Router();

router.get('/recent', getRecentMatches);
router.get('/player/:playerID/profile', getPlayerProfile);
router.get('/player/:playerID', getMatchesByPlayer);

export default router;