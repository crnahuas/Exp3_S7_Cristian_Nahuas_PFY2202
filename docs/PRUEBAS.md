# Pruebas de Rumbo

Cypress verifica los recorridos completos en Chrome: interfaz React, rutas, consultas REST, Apollo y respuestas de MSW en el navegador. Jest y React Testing Library comprueban componentes, hooks, validadores e integración de datos. ESLint detecta errores estáticos, variables sin uso, usos incorrectos de hooks y patrones inseguros en pruebas Cypress.

## Ejecutar

Requiere Node.js 24 y Chrome instalado. Las dependencias están fijadas en `package-lock.json`.

```bash
npm ci
npx cypress install
npm run lint
npm test
npm run test:coverage
npm run test:e2e
```

`npm run test:e2e` compila la aplicación, inicia Vite en el puerto 5177 y la vista previa en 4180, espera su respuesta HTTP, ejecuta los dos archivos Cypress y cierra los servidores. Esos puertos deben estar disponibles. El proceso termina con error si falla la compilación o queda una prueba fallida, omitida o pendiente. No se usan reintentos automáticos que oculten intermitencias.

Para seguir las acciones visualmente en Cypress, abre dos terminales:

```bash
npm start
```

```bash
npm run cypress:open
```

Selecciona `recorridos.cy.js` en E2E Testing. Para observar `produccion.cy.js`, ejecuta `npm run build` y `npm run preview` en una terminal, y `npm run cypress:open:production` en otra. Este comando aplica la URL de producción y selecciona su archivo de pruebas.

## Recorridos E2E con Cypress

| Caso | Acciones y resultado esperado |
| --- | --- |
| 01. Inicio y detalle | Buscar «rio de janeiro» sin tildes y filtrar Playa; abrir Río y comprobar su ficha, vuelo y Casa Ipanema. |
| 02. Filtros e historial | Filtrar Chile, ordenar A–Z y buscar Atacama; entrar al detalle y volver conservando filtros; limpiar y recuperar seis destinos. |
| 03. Selección y precio | Elegir vuelo y hotel en Puerto Natales; comprobar $373.990 y que las opciones agotadas estén deshabilitadas; ocultarlas sin alterar el total. |
| 04. Estadía y destino | Cambiar de cinco a siete noches; limpiar las selecciones y recalcular $471.990; cambiar fecha y destino sin reutilizar opciones anteriores. |
| 05. Error REST | Simular HTTP 500, mostrar una alerta y recuperar seis destinos mediante Reintentar. |
| 06. GraphQL parcial | Recuperar un error GraphQL; simular hoteles no disponibles, seleccionar un vuelo y mostrar su subtotal; reintentar y recuperar hoteles. |
| 07. Móvil | Usar 390 × 844 px; abrir y cerrar menú con Escape, comprobar foco, navegar y elegir alternativas sin desbordamiento horizontal. |
| 08. Rutas inexistentes | Mostrar 404 para un destino inexistente y la página de ruta desconocida; volver al catálogo y recuperar el foco. |
| 09. Carga y vacíos | Mostrar carga lenta, diferenciar catálogo vacío de búsqueda sin coincidencias y recuperar todos los destinos. |
| 10. Producción | Ignorar parámetros de simulación, ocultar controles de desarrollo, calcular un viaje y recargar la ruta limpiando selecciones de sesión. |

`cypress.config.js` define URL, aislamiento, tiempos máximos, tamaño de pantalla y capturas. `cypress/support/e2e.js` registra consultas accesibles, selección del viaje y capturas tras cada caso. `recorridos.cy.js` usa el servidor de desarrollo; `produccion.cy.js`, la compilación de Vite.

Cada prueba comienza con `cy.visit` y cachés nuevas de la aplicación. Las consultas usan roles y nombres visibles con Testing Library, sin depender de clases CSS. Las aserciones `should` esperan los cambios de React y del servicio; no se usan esperas fijas. Las comprobaciones de listas también se reintentan hasta obtener el estado esperado.

MSW registra un Service Worker real antes de montar React. REST y GraphQL atraviesan sus clientes HTTP y responden con los handlers y el esquema del proyecto. Los escenarios `rest=500`, `rest=slow`, `rest=empty`, `gql=graphql` y `gql=partial` se activan mediante URL o controles de desarrollo. La compilación de producción ignora esos parámetros. No se sustituyen las respuestas con `cy.intercept`; los recorridos también ejercitan MSW y sus contratos.

Estas pruebas validan el frontend contra servicios simulados. Para comprobar un backend real hace falta un entorno de pruebas con esos servicios, sus datos y sus credenciales de prueba.

## Jest, RTL y cobertura

| Suite | Responsabilidad |
| --- | --- |
| `app.test.jsx` | Navegación, cálculo, imágenes, respuestas tardías y recuperación. |
| `flows.test.jsx` | Búsqueda, errores REST, contratos, datos parciales, selección y accesibilidad. |
| `components.test.jsx` | Tarjetas, disponibilidad, teclado, resumen y estados de carga. |
| `api.test.js` | HTTP, red, JSON, validación y cancelación de solicitudes. |
| `graphql.test.js` | Apollo, esquema GraphQL, errores, datos parciales y caché. |
| `validators.test.js` | Datos incompletos, moneda, precios, disponibilidad, fechas y horas. |
| `format.test.js` | Pesos chilenos, búsqueda normalizada y fechas. |
| `startup.test.jsx` | Espera del Service Worker, fallo de arranque y servicios externos. |
| `stay.test.jsx` | Estadías de 1 a 14 noches, fechas, totales, cachés y limpieza. |
| `hooks.test.jsx` | Consultas deshabilitadas, recuperación de caché, reintentos, escenarios permitidos y controles de desarrollo y producción. |
| `travel-hook.test.jsx` | Respuestas incompletas, consulta deshabilitada, mensajes de error y rechazos de actualización del hook GraphQL. |

`tests/setup.js` inicia MSW y restaura sus handlers después de cada prueba. Una solicitud sin handler hace fallar el caso, incluso si la aplicación captura el error de red. Cada montaje crea sus propias cachés TanStack Query y Apollo y las libera al terminar. `findByRole` y `waitFor` esperan cambios observables; `userEvent` reproduce interacciones.

La suite `travel-hook.test.jsx` aísla el límite de Apollo para reproducir respuestas incompletas y rechazos; las suites de integración usan Apollo y MSW reales. Esto permite comprobar el contrato del hook sin reemplazar las verificaciones HTTP de la aplicación.

`collectCoverageFrom` incluye todos los JS y JSX de `src/`, también archivos no ejecutados, mocks y herramientas de desarrollo. Jest exige un mínimo global del 90% en sentencias, funciones, líneas y ramas. El informe `coverage/index.html` muestra los pendientes por archivo; `coverage/coverage-summary.json`, `coverage/coverage-final.json` y `coverage/lcov.info` conservan la medición. La cobertura de Jest y los recorridos Cypress se informan por separado.

## Evidencias y revisión en navegador

```bash
npm run evidencias
```

El comando reúne ESLint, Jest con cobertura, compilación y Cypress en [un informe HTML](../evidencias/informe.html). Los resultados originales quedan en JSON y los logs en TXT. Cada caso Cypress guarda una captura completa de la aplicación y otra del runner con sus comandos y aserciones; también hay capturas de errores y respuestas parciales antes de su recuperación. No se alteran las capturas para representar resultados distintos de los ejecutados.

La revisión visual complementa las aserciones: recorrer Inicio, catálogo, detalle y resumen; comprobar lectura, fotografías, foco, menú móvil y ausencia de desbordamiento. Los recorridos complementarios de Playwright se ejecutan así:

```bash
npx playwright install chromium firefox webkit
npm run test:navegadores
```

Esta revisión incluye Chromium, Firefox, WebKit, escritorio, móvil, tablet y subdirectorio de alojamiento. Guarda sus propios resultados en `evidencias/playwright-resultados.json`, sus capturas en `evidencias/capturas/` y el informe interactivo en `playwright-report/`.

## Mantener las pruebas

Al añadir una función, actualizar primero los comportamientos esperados en la suite de componente o servicio correspondiente. Si cambia un recorrido visible, ampliar también el archivo Cypress que lo cubre. Para una nueva integración, agregar su handler MSW y comprobar éxito, carga, error y recuperación.

Preferir nombres y roles accesibles; usar `should` o consultas asincrónicas para esperar condiciones observables. Mantener los casos independientes y comprobar los cálculos con importes esperados explícitos. Después de modificar escenarios, ejecutar `npm run evidencias` para que informe, capturas y resultados correspondan al código actual. Revisar las ramas pendientes del informe de cobertura junto con su comportamiento esperado.

La configuración sigue las [prácticas recomendadas de Cypress](https://docs.cypress.io/app/core-concepts/best-practices), su [API de capturas](https://docs.cypress.io/api/commands/screenshot) y la [configuración de ESLint](https://eslint.org/docs/latest/use/configure/configuration-files).
