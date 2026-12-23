import { accountHandler } from '../server/accounts.mjs';
import { sendVercel } from '../server/core.mjs';
export default async function handler(req,res){
  // Vercel sets x-vercel-forwarded-for to the incoming client IP.
  const ip=String(req.headers['x-vercel-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim();
  return sendVercel(res,await accountHandler(req.method,req.body,req.headers,ip));
}
