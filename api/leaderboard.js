import { leaderboardHandler, sendVercel } from '../server/core.mjs';
export default async function handler(req, res) {
  return sendVercel(res, await leaderboardHandler(req.method));
}
