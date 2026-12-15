import express from 'express';
import cors from 'cors';
import matchRoutes from './routes/matchRoutes.js';
import statsRoutes from './routes/statsRoutes.js';

const app = express();

app.use(cors());
app.use('/api/matches', matchRoutes);
app.use('/api/stats', statsRoutes);

export default app;