import express from 'express';
import { getCharStats } from '../controllers/statsController.js';

const router = express.Router();

router.get('/characters', getCharStats);

export default router;