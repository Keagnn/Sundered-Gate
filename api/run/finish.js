import { finishHandler, sendVercel } from '../../server/core.mjs';
export default async function handler(req, res) {
  return sendVercel(res, await finishHandler(req.method, req.body, req.headers));
}
