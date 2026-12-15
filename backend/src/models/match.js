import mongoose from 'mongoose';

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

matchSchema.index({ 'p1.playerID': 1 });
matchSchema.index({ 'p2.playerID': 1 });

const Match = mongoose.model('Match', matchSchema, 'matches');

export default Match;