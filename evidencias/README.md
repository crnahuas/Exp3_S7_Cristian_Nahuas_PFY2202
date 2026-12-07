# Evidencias de pruebas

Abre [informe.html](informe.html) para consultar el resultado de ESLint, cobertura Jest y recorridos E2E con Cypress, con enlaces a los logs originales y a cada captura.

| Archivo o carpeta | Contenido |
| --- | --- |
| `resumen.json` | Estado de la verificación, fecha, cobertura y navegador utilizado. |
| `jest-resultados.json` y `jest-salida.txt` | Casos, aserciones y salida original de Jest y RTL. |
| `lint-salida.txt` | Salida del análisis estático. |
| `cypress/resultados.json` | Resultados originales devueltos por Cypress, casos, tiempos, versiones y capturas. |
| `cypress-salida.txt` | Salida de las pruebas Cypress en desarrollo y producción. |
| `cypress/servidores.txt` | Salida de Vite durante las pruebas. |
| `cypress/capturas/` | Capturas de la aplicación y del runner por caso; estados de error y datos parciales. |
| `capturas/` | Capturas de la revisión complementaria de navegadores con Playwright. |
| `playwright-resultados.json` | Resultados de los recorridos complementarios. |

Genera la verificación principal con `npm run evidencias` y la revisión complementaria con `npm run test:navegadores`. [Pruebas](../docs/PRUEBAS.md) explica sus escenarios, expectativas y aislamiento. La cobertura detallada se genera localmente en `coverage/`.
