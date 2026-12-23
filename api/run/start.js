import { startHandler, sendVercel } from '../../server/core.mjs';
export default async function handler(req, res) {
  return sendVercel(res, await startHandler(req.method, req.headers, typeof req.body==='string'?JSON.parse(req.body):req.body));
}
