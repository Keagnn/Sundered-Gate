import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const isDeployed = Boolean(process.env.VERCEL);
const dbReady = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const privateKey = process.env.RUN_SIGNING_SECRET || (isDeployed ? '' : 'only-for-local-development-change-me');
const scoreFile = join(process.cwd(), '.local-data', 'leaderboard.json');
let writeChain = Promise.resolve();

export function jsonResponse(status, data) {
  return { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, body: data };
}

function issueToken(accountId,classId,mapId) {
  const payload = { v: 1, id: randomUUID(), at: Date.now(), accountId, classId, mapId };
  const raw = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = createHmac('sha256', privateKey).update(raw).digest('base64url');
  return `${raw}.${sig}`;
}

export function readToken(token) {
  if (!privateKey || typeof token !== 'string' || token.length > 1000) return null;
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const expected = createHmac('sha256', privateKey).update(parts[0]).digest('base64url');
  const x = Buffer.from(expected);
  const y = Buffer.from(parts[1]);
  if (x.length !== y.length || !timingSafeEqual(x, y)) return null;
  try {
    const data = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    if (data.v !== 1 || typeof data.id !== 'string' || !Number.isFinite(data.at)) return null;
    const age = Date.now() - data.at;
    if (age < -5000 || age > 3 * 60 * 60 * 1000) return null;
    return { runId: data.id, accountId: data.accountId, classId: data.classId, mapId:data.mapId??'broken-threshold', secondsSinceStart: Math.max(0, Math.floor(age / 1000)) };
  } catch { return null; }
}

function cloudHeaders() {
  return {
    apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json'
  };
}

async function cloudRequest(method, endpoint, body) {
  const root = process.env.SUPABASE_URL?.replace(/\/+$/, '');
  const response = await fetch(`${root}/rest/v1/${endpoint}`, {
    method, headers: { ...cloudHeaders(), ...(method === 'POST' ? { Prefer: 'return=minimal' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) {
    const error = await response.text();
    if (response.status === 409 || error.includes('23505')) {
      const e = new Error('Score for this run was already submitted'); e.status = 409; throw e;
    }
    console.error('Supabase request failed:', response.status, error.slice(0, 450));
    throw new Error('Leaderboard database is temporarily unavailable');
  }
  return method === 'GET' ? response.json() : undefined;
}

async function readLocalScores() {
  try { return JSON.parse(await readFile(scoreFile, 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return []; throw e; }
}

function collectBestScores(rows, best, limit) {
  for (const row of rows) {
    const key = row.account_id;
    if (!key) continue;
    if (!best.has(key)) best.set(key, row);
    if (best.size >= limit) break;
  }
}

async function getScores(limit = 10) {
  const best = new Map();
  if (dbReady) {
    // Read ranked runs in pages until we have enough distinct players.
    const pageSize = 100;
    let offset = 0;
    while (best.size < limit) {
      const rows = await cloudRequest('GET', `leaderboard_scores?account_id=not.is.null&select=account_id,player_name,score,kills,boss_kills,duration_seconds,level,created_at&order=score.desc,created_at.asc,run_id.asc&limit=${pageSize}&offset=${offset}`);
      collectBestScores(rows, best, limit);
      if (rows.length < pageSize) break;
      offset += rows.length;
    }
  } else {
    if (isDeployed) throw new Error('Public leaderboard has not been configured yet');
    collectBestScores((await readLocalScores()).sort((a, b) => b.score - a.score || a.created_at.localeCompare(b.created_at)), best, limit);
  }
  return [...best.values()].map(({account_id, ...row}) => row);
}

async function storeScore(entry) {
  if (dbReady) return cloudRequest('POST', 'leaderboard_scores', entry);
  if (isDeployed) throw new Error('Public leaderboard has not been configured yet');
  const saving = writeChain.then(async () => {
    const scores = await readLocalScores();
    if (scores.some(s => s.run_id === entry.run_id)) {
      const e = new Error('Score for this run was already submitted'); e.status = 409; throw e;
    }
    scores.push(entry);
    scores.sort((a, b) => b.score - a.score || a.created_at.localeCompare(b.created_at));
    await mkdir(join(process.cwd(), '.local-data'), { recursive: true });
    await writeFile(scoreFile, JSON.stringify(scores.slice(0, 500), null, 2));
  });
  writeChain = saving.catch(() => {});
  return saving;
}

export async function leaderboardHandler(method) {
  if (method !== 'GET') return jsonResponse(405, { error: 'Method not allowed' });
  try {
    return jsonResponse(200, { scope: dbReady ? 'global' : (isDeployed ? 'unconfigured' : 'local'), scores: await getScores() });
  } catch (e) { return jsonResponse(503, { error: e.message }); }
}

async function authenticatedAccount(headers) {
  const { accountHandler } = await import('./accounts.mjs');
  const result = await accountHandler('GET', null, headers);
  return result.body.account || null;
}

export async function startHandler(method, headers = {}, body = {}) {
  if (method !== 'POST') return jsonResponse(405, { error: 'Method not allowed' });
  if (!privateKey || (isDeployed && !dbReady)) return jsonResponse(503, { error: 'Leaderboard is not configured yet' });
  const account = await authenticatedAccount(headers);
  if (!account) return jsonResponse(401, { error: 'Sign in to submit leaderboard scores.' });
  const classId=body?.classId??'warrior',mapId=body?.mapId??'broken-threshold';
  if(!['broken-threshold','ashen-wastes'].includes(mapId))return jsonResponse(400,{error:'Invalid realm'});
  if(!['warrior','ranger','sorcerer','necromancer'].includes(classId))return jsonResponse(400,{error:'Invalid character class'});
  if(classId==='necromancer'&&Number(account.mastery?.killMilestone?.total??account.best_kills??0)<5000)return jsonResponse(403,{error:'Necromancer requires 5,000 enemy kills.'});
  return jsonResponse(200, { token: issueToken(account.id,classId,mapId) });
}

export async function finishHandler(method, body, headers = {}) {
  if (method !== 'POST') return jsonResponse(405, { error: 'Method not allowed' });
  if (isDeployed && !dbReady) return jsonResponse(503, { error: 'Leaderboard is not configured yet' });
  const session = readToken(body?.token);
  if (!session) return jsonResponse(400, { error: 'Invalid or expired game session' });
  const account = await authenticatedAccount(headers);
  if (!account || session.accountId !== account.id) return jsonResponse(401, { error: 'Sign in to the account that started this run.' });
  const name = account.username;
  const kills = body?.kills;
  const bossKills = body?.bossKills;
  const duration = body?.durationSeconds;
  const level = body?.level;
  if (!/^[a-zA-Z0-9 _-]{2,18}$/.test(name)) return jsonResponse(400, { error: 'Name must be 2–18 letters, numbers, spaces, _ or -' });
  if (![kills, bossKills, duration, level].every(Number.isSafeInteger)) return jsonResponse(400, { error: 'Invalid score data' });
  if (kills < 0 || bossKills < 0 || duration < 0 || level < 1 || duration > 10800 ||
      duration > session.secondsSinceStart + 7 ||
      kills > duration * 12 + 25 || bossKills > Math.floor(duration / 75) ||
      bossKills > kills || level > kills + 1 || level > 200) {
    return jsonResponse(400, { error: 'Run statistics failed validation' });
  }
  const score = kills * 100 + bossKills * 500 + duration * 3;
  const entry = {
    run_id: session.runId,
    player_name: name,
    account_id: account.id,
    score, kills, boss_kills: bossKills,
    duration_seconds: duration,
    level, created_at: new Date().toISOString()
  };
  try {
    await storeScore(entry);
    return jsonResponse(201, { success: true, score });
  } catch (e) { return jsonResponse(e.status || 503, { error: e.message }); }
}

export function sendVercel(res, result) {
  for (const [key, value] of Object.entries(result.headers)) res.setHeader(key, value);
  return res.status(result.status).json(result.body);
}
