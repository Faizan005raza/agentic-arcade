import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';

// Keep the long check in CI so its process and evidence survive agent turns.
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], { stdio: 'inherit' });
try {
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    if (server.exitCode !== null) throw new Error('Preview exited before readiness');
    try { ready = (await fetch('http://127.0.0.1:4173/agentic-arcade/')).ok; } catch { /* startup */ }
    if (ready) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  if (!ready) throw new Error('Preview readiness deadline exceeded');
  await import('./endurance.mjs');
  const result = JSON.parse(await readFile('evidence/endurance.json', 'utf8'));
  if (result.elapsed < 600000 || result.errors.length || result.first100Pass !== 100) {
    throw new Error('Endurance or initial tick bounds failed; inspect retained JSON');
  }
} finally {
  server.kill('SIGTERM');
}
