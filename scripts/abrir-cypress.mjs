import cypress from 'cypress';
// Evita iniciar Electron como Node cuando la terminal proviene de un editor.
delete process.env.ELECTRON_RUN_AS_NODE;
try {
  await cypress.open({
    e2e: true,
    browser: process.env.CYPRESS_BROWSER || 'chrome',
    ...(process.argv.includes('--production') ? { config: { baseUrl: 'http://127.0.0.1:4180', specPattern: 'cypress/e2e/produccion.cy.js' } } : {}),
  });
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
