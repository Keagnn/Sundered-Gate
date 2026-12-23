import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { leaderboardHandler, startHandler, finishHandler } from './core.mjs';

import { accountHandler } from './accounts.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const port = Number(process.env.PORT || 3000);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon' };

const app = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const pathname = url.pathname;
    if (pathname === '/__local_revision' && process.env.SG_AUTO_SYNC === '1') {
      const revision = execFileSync('git', ['rev-parse','HEAD'], {cwd:resolve(root,'..'),encoding:'utf8'}).trim();
      res.writeHead(200, {'Content-Type':'text/plain','Cache-Control':'no-store'});
      res.end(revision); return;
    }
    if (pathname.startsWith('/api/')) {
      let body = null;
      if (req.method === 'POST') {
        const chunks = [];
        let bytes = 0;
        for await (const chunk of req) {
          bytes += chunk.length;
          if (bytes > 16_384) { res.writeHead(413); res.end(); return; }
          chunks.push(chunk);
        }
        try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
        catch { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: 'Malformed JSON' })); return; }
      }
      const response = pathname === '/api/account' ? await accountHandler(req.method, body, req.headers, req.socket.remoteAddress)
        : pathname === '/api/leaderboard' ? await leaderboardHandler(req.method)
        : pathname === '/api/run/start' ? await startHandler(req.method)
        : pathname === '/api/run/finish' ? await finishHandler(req.method, body)
        : { status: 404, headers: { 'Content-Type': 'application/json' }, body: { error: 'Not found' } };
      res.writeHead(response.status, response.headers);
      res.end(JSON.stringify(response.body));
      return;
    }
    const filePath = resolve(root, `.${decodeURIComponent(pathname === '/' ? '/index.html' : pathname)}`);
    if (filePath !== root && !filePath.startsWith(root + sep)) { res.writeHead(403); res.end(); return; }
    const s = await stat(filePath);
    if (!s.isFile()) throw new Error('Not a file');
    res.writeHead(200, { 'Content-Type': types[extname(filePath)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    const bytes = await readFile(filePath);
    if (process.env.SG_AUTO_SYNC === '1' && extname(filePath) === '.html' && pathname !== '/play.html') {
      const revision = execFileSync('git',['rev-parse','HEAD'],{cwd:resolve(root,'..'),encoding:'utf8'}).trim();
      const reload = '<script>setInterval(async()=>{try{const r=await fetch("/__local_revision",{cache:"no-store"});if(r.ok&&(await r.text()).trim()!=='+JSON.stringify(revision)+')location.reload()}catch{}},3000)</script>';
      res.end(bytes.toString('utf8').replace('</body>',reload+'</body>'));
    } else res.end(bytes);
  } catch (e) {
    res.writeHead(e.code === 'ENOENT' ? 404 : 500);
    res.end(e.code === 'ENOENT' ? 'Not found' : 'Server error');
  }
});
app.listen(port, '0.0.0.0', () => {
  console.log(`\nSUNDERED GATE available at http://localhost:${port}`);
  console.log(`On your phone (same Wi-Fi): http://YOUR_COMPUTER_IP:${port}`);
  console.log('Local leaderboard persists to .local-data/leaderboard.json\n');
});
