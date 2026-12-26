import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Assemble the optimized MP3 from repository-safe binary parts at build time.
// The complete playable MP3 is intentionally generated rather than checked in.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, 'public/audio/juggernaut-scott-buckley.mp3');
const parts = Array.from({ length: 12 }, (_, i) =>
  resolve(root, `public/audio/parts/juggernaut-${String(i).padStart(2, '0')}.part`)
);
const bytes = Buffer.concat(await Promise.all(parts.map(path => readFile(path))));
await mkdir(dirname(output), { recursive: true });
await writeFile(output, bytes);
console.log(`Soundtrack generated: ${(bytes.length / 1024 / 1024).toFixed(2)} MiB`);

const archonParts=Array.from({length:9},(_,i)=>resolve(root,`public/audio/archon/battle-${String(i).padStart(2,'0')}.part`));
const archonBytes=Buffer.concat(await Promise.all(archonParts.map(path=>readFile(path))));
await writeFile(resolve(root,'public/audio/archon/battle.mp3'),archonBytes);
console.log(`Archon soundtrack generated: ${(archonBytes.length/1024/1024).toFixed(2)} MiB`);
