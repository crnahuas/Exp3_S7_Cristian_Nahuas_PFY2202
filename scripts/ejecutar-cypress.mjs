import { spawn } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import cypress from 'cypress';

// Algunos editores heredan esta variable de Electron; Cypress necesita iniciar su aplicación.
delete process.env.ELECTRON_RUN_AS_NODE;
const folder = 'evidencias/cypress';
await mkdir(folder, { recursive: true });
await rm(`${folder}/capturas`, { recursive: true, force: true });
await rm(`${folder}/resultados.json`, { force: true });
const servers = [];
const runs = [];
let serverLog = '';
async function start(script, url) {
  const child = spawn('npm', ['run', script, '--', '--strictPort'], {
    detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'],
  });
  servers.push(child);
  child.stdout.on('data', (chunk) => { serverLog += chunk; });
  child.stderr.on('data', (chunk) => { serverLog += chunk; });
  for (let attempt = 0; attempt < 100; attempt++) {
    if (child.exitCode !== null) throw new Error(`El servidor ${script} terminó: ${serverLog}`);
    try { if ((await fetch(url)).ok) return; } catch { /* Servidor iniciando. */ }
    await delay(200);
  }
  throw new Error(`El servidor ${script} no respondió en ${url}`);
}
try {
  const build = spawn('npm', ['run', 'build'], { stdio: 'inherit' });
  await new Promise((resolve, reject) => {
    build.on('error', reject);
    build.on('exit', (code) => code === 0 ? resolve() : reject(new Error('Falló la compilación')));
  });
  await start('dev', 'http://127.0.0.1:5177');
  await start('preview', 'http://127.0.0.1:4180');
  for (const [mode, baseUrl, spec] of [
    ['desarrollo', 'http://127.0.0.1:5177', 'cypress/e2e/recorridos.cy.js'],
    ['produccion', 'http://127.0.0.1:4180', 'cypress/e2e/produccion.cy.js'],
  ]) {
    const result = await cypress.run({ browser: process.env.CYPRESS_BROWSER || 'chrome', spec, config: { baseUrl, specPattern: spec } });
    runs.push({ mode, ...result });
    await writeFile(`${folder}/resultados.json`, JSON.stringify(runs, null, 2) + '\n');
    if (result.status === 'failed' || result.totalFailed || result.totalPending || result.totalSkipped || !result.totalTests)
      throw new Error(`Cypress ${mode} terminó sin completar todas las pruebas correctamente`);
  }
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  for (const child of servers) {
    if (child.exitCode === null) {
      if (process.platform === 'win32') child.kill();
      else process.kill(-child.pid, 'SIGTERM');
    }
  }
  await writeFile(`${folder}/servidores.txt`, serverLog);
}
