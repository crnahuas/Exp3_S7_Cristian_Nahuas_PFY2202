import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
await mkdir('evidencias', { recursive: true });
const checks = [];
for (const [name, args, file] of [
  ['ESLint', ['run', 'lint'], 'lint-salida.txt'],
  ['Jest y RTL', ['run', 'test:coverage', '--', '--json', '--outputFile=evidencias/jest-resultados.json'], 'jest-salida.txt'],
  ['Cypress E2E', ['run', 'test:e2e'], 'cypress-salida.txt'],
]) {
  let output = '';
  const child = spawn('npm', args, { stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', (chunk) => { output += chunk; process.stdout.write(chunk); });
  child.stderr.on('data', (chunk) => { output += chunk; process.stderr.write(chunk); });
  const code = await new Promise((resolve, reject) => { child.on('error', reject); child.on('exit', resolve); });
  // Eliminar códigos ANSI del log de terminal.
  // eslint-disable-next-line no-control-regex
  await writeFile(`evidencias/${file}`, output.replace(/\u001b\[[0-9;]*m/g, ''));
  checks.push({ name, code, file });
}
const read = async (file, fallback) => {
  try { return JSON.parse(await readFile(file, 'utf8')); } catch { return fallback; }
};
const jest = await read('evidencias/jest-resultados.json', {});
const coverage = await read('coverage/coverage-summary.json', {});
const cypress = await read('evidencias/cypress/resultados.json', []);
const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const date = new Date().toISOString();
const ok = checks.every((check) => check.code === 0);
const metadata = { date, timezone: 'America/Santiago', ok, checks, jest: { tests: jest.numTotalTests, passed: jest.numPassedTests }, coverage: coverage.total, cypress: cypress.map((run) => ({ mode: run.mode, tests: run.totalTests, passed: run.totalPassed, failed: run.totalFailed, browser: run.browserName, version: run.browserVersion })) };
await writeFile('evidencias/resumen.json', JSON.stringify(metadata, null, 2) + '\n');
const tests = cypress.flatMap((run) => (run.runs || []).flatMap((spec) => (spec.tests || []).map((test) => `<tr><td>${escape(run.mode)}</td><td>${escape(test.title.join(' › '))}</td><td>${escape(test.state)}</td></tr>`)));
const screenshots = cypress.flatMap((run) => (run.runs || []).flatMap((spec) => (spec.screenshots || []).map((capture) => {
  const relative = capture.path.replaceAll('\\', '/').split('/evidencias/').pop();
  const mobile = capture.width <= 600;
  return `<figure class="capture${mobile ? ' capture-mobile' : ''}" style="--capture-width:${Number(capture.width)}px"><a class="capture-preview" href="${encodeURI(relative)}" aria-label="Abrir captura original: ${escape(capture.name)}"><img loading="lazy" width="${Number(capture.width)}" height="${Number(capture.height)}" src="${encodeURI(relative)}" alt="${escape(capture.name || 'Captura Cypress')}"></a><figcaption>${escape(capture.name)} · ${escape(run.browserName)} ${escape(run.browserVersion)}${mobile ? ' · Captura móvil: desplaza para verla completa o haz clic para abrir el original.' : ''}</figcaption></figure>`;
})));
await writeFile('evidencias/informe.html', `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Pruebas de Rumbo</title><style>body{font:16px/1.6 system-ui;max-width:1150px;margin:40px auto;padding:0 20px;color:#163342;background:#f5f7f8}h1,h2{line-height:1.2}table{border-collapse:collapse;width:100%;background:white}td,th{padding:12px;text-align:left;border:1px solid #c7d1d6}img{display:block;width:100%;height:auto}figure.capture{margin:30px auto;max-width:min(100%,var(--capture-width))}.capture-preview{display:block;border:1px solid #c7d1d6;box-sizing:border-box}.capture-mobile .capture-preview{max-height:760px;max-height:min(80vh,760px);overflow-y:auto;overscroll-behavior:contain}.capture figcaption{margin-top:8px;overflow-wrap:anywhere;font-size:14px;line-height:1.5}a{color:#075b91}</style><h1>Pruebas de Rumbo</h1><p>${ok ? 'Verificación correcta' : 'Verificación con fallos'} · ${escape(new Intl.DateTimeFormat('es-CL', { dateStyle: 'long', timeStyle: 'medium', timeZone: 'America/Santiago' }).format(new Date(date)))} (Chile)</p><p>Jest y RTL: ${jest.numPassedTests ?? 'sin resultado'}/${jest.numTotalTests ?? 'sin resultado'} pruebas. Cypress: ${cypress.reduce((sum, run) => sum + (run.totalPassed || 0), 0)} aprobadas. Las integraciones REST y GraphQL responden mediante MSW local.</p><h2>Verificaciones</h2><ul>${checks.map((check) => `<li>${escape(check.name)}: ${check.code === 0 ? 'correcto' : 'falló'} · <a href="${check.file}">Salida original</a></li>`).join('')}</ul><h2>Cobertura de Jest</h2><table><tr><th>Métrica</th><th>Cobertura</th></tr>${Object.entries(coverage.total || {}).filter(([key]) => key !== 'branchesTrue').map(([key, value]) => `<tr><td>${escape(key)}</td><td>${value.pct}%</td></tr>`).join('')}</table><h2>Recorridos Cypress</h2><table><tr><th>Entorno</th><th>Comportamiento esperado</th><th>Resultado</th></tr>${tests.join('')}</table><p><a href="cypress/resultados.json">Resultados originales de Cypress</a> · <a href="jest-resultados.json">Resultados originales de Jest</a> · <a href="../coverage/index.html">Cobertura por archivo (generada localmente)</a></p><h2>Capturas del runner de Cypress</h2>${screenshots.join('')}</html>`);
if (!ok) process.exitCode = 1;
