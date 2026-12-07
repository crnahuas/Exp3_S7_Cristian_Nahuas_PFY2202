# Rumbo

[Repositorio en GitHub](https://github.com/crnahuas/Exp3_S7_Cristian_Nahuas_PFY2202)

Rumbo permite explorar destinos de Chile y Sudamérica, comparar vuelos y hoteles, y calcular el valor de un viaje para una persona. Los destinos se consultan mediante REST; los vuelos y alojamientos, mediante GraphQL con Apollo Client.

## Ejecutar

Requiere Node.js 24 y npm.

```bash
npm ci
npm run dev
```

La aplicación se abre en `http://127.0.0.1:5177/`. También se puede iniciar con `npm start`.

## Usar la aplicación

1. Busca un lugar desde Inicio o entra a Destinos.
2. Filtra por país o tipo de viaje. También puedes buscar por nombre o actividad y ordenar alfabéticamente.
3. Abre un destino para consultar sus actividades y las opciones de vuelo y hotel.
4. Elige una salida, configura una estadía de 1 a 14 noches y selecciona un vuelo y un alojamiento disponibles.
5. Revisa el resumen: suma el vuelo de ida y vuelta y las noches elegidas de una habitación para una persona.

Los precios están en pesos chilenos. Por ejemplo, el vuelo de Aerolínea Horizonte a Puerto Natales y cinco noches en Refugio del Fiordo suman $373.990 CLP para la salida del 12 de enero de 2027.

Cambiar de destino, fecha o duración limpia la selección. Las opciones agotadas están deshabilitadas y pueden ocultarse con **Solo opciones disponibles**. La selección y la caché se mantienen durante la sesión; se eliminan al recargar.

La búsqueda ignora tildes y mayúsculas. El texto, país, experiencia y orden se guardan en la URL, por lo que puedes volver desde el detalle sin perder los filtros.

## Pantallas

| Ruta después de `#`        | Función                                             |
| -------------------------- | --------------------------------------------------- |
| `/`                        | Buscador y selección de destinos.                   |
| `/destinos`                | Catálogo, filtros y orden.                          |
| `/destinos/:destinationId` | Información del destino, vuelos, hoteles y resumen. |
| `/como-viajar`             | Instrucciones de uso y preguntas frecuentes.        |
| Otras rutas                | Página no encontrada con acceso a los destinos.     |

React Router utiliza HashRouter para admitir enlaces directos y recargas en alojamiento estático. La navegación actualiza el título de la pestaña, el enlace activo, el foco y la posición de la página. El menú móvil se puede cerrar con Escape.

## Componentes

| Componente                    | Responsabilidad                                                  |
| ----------------------------- | ---------------------------------------------------------------- |
| `Layout`                      | Cabecera, navegación, menú móvil, pie y foco al navegar.         |
| `DestinationCard`             | Fotografía, país, actividades y acceso al detalle.               |
| `TravelPlanner`               | Salida, duración, disponibilidad y selección de alternativas.    |
| `FlightCard`                  | Horarios, ruta, precio y asientos disponibles.                   |
| `HotelCard`                   | Categoría, servicios, fechas, precio y habitaciones disponibles. |
| `TripSummary`                 | Cálculo del vuelo y la estadía seleccionados.                    |
| `RequestState` y `EmptyState` | Carga, errores, recuperación y resultados vacíos.                |
| `TravelImage`                 | Carga de fotografías locales y respaldo si una imagen falla.     |

Los detalles de estado y composición están en [Componentes](docs/COMPONENTES.md). Los colores se definen en `src/styles/global.css` y la distribución de cada componente utiliza CSS Modules. Las fotografías y fuentes se sirven localmente; las referencias de las fotografías están en [imagenes.json](docs/imagenes.json).

## Servicios

| Solicitud                           | Datos                                         |
| ----------------------------------- | --------------------------------------------- |
| `GET /api/destinations?limit=3`     | Destinos de Inicio.                           |
| `GET /api/destinations`             | Destinos del catálogo y selector.             |
| `GET /api/destinations/:id`         | Ficha de un destino.                          |
| `POST /graphql` con `TravelOptions` | Vuelos y hoteles asociados a `destinationId`. |

Mock Service Worker intercepta las solicitudes HTTP y responde con datos locales. La aplicación espera su activación antes de consultar. Las vistas acceden a los servicios mediante hooks y no importan directamente los datos del mock.

TanStack Query conserva resultados REST durante cinco minutos y cancela consultas que dejan de usarse. Apollo Client separa su caché por destino, salida y duración. Buscar, ordenar y filtrar reutiliza el catálogo; cambiar fecha o duración solicita las alternativas correspondientes, salvo que ya estén en caché. GraphQL se ejecuta después de obtener un destino válido.

La explicación de consultas, caché y respuestas parciales está en [Integración](docs/INTEGRACION.md).

## Pruebas y evidencias

Cypress ejecuta los recorridos E2E en Chrome contra la aplicación real: nueve casos en desarrollo y uno sobre la compilación de producción. MSW responde las integraciones REST y GraphQL en el navegador; los escenarios de error solo están disponibles en desarrollo.

```bash
npm run test:e2e
```

El comando compila, inicia los servidores, ejecuta Cypress, guarda resultados y capturas en `evidencias/cypress/` y cierra los servidores al finalizar. No necesita Cypress Cloud ni una cuenta de Cypress.

Para observar y editar los recorridos en el runner interactivo, ejecuta en dos terminales:

```bash
npm start
```

```bash
npm run cypress:open
```

Jest y React Testing Library verifican componentes, servicios y hooks. La cobertura incluye todos los JS y JSX de `src/`, también los archivos que no se ejecutaron. Los mínimos globales son 90% en sentencias, funciones, líneas y ramas.

```bash
npm test
npm run test:coverage
npm run lint
npm run evidencias
```

`npm run evidencias` reúne ESLint, Jest con cobertura, compilación y Cypress; genera [el informe de resultados](evidencias/informe.html), logs originales, JSON y capturas de la aplicación y del runner. Un caso fallido, omitido o pendiente hace fallar la verificación.

[Pruebas](docs/PRUEBAS.md) explica los escenarios, las respuestas esperadas y cómo ampliar las suites. [Despliegue](docs/DESPLIEGUE.md) describe alojamiento y servicios externos.

## Comandos

| Comando | Uso |
| --- | --- |
| `npm start` | Desarrollo en `http://127.0.0.1:5177/`. |
| `npm run build` | Genera la compilación en `dist/`. |
| `npm run preview` | Compilación en `http://127.0.0.1:4180/`. |
| `npm test` | Pruebas Jest y RTL. |
| `npm run test:coverage` | Pruebas y cobertura con mínimos del 90%. |
| `npm run test:watch` | Pruebas al editar archivos. |
| `npm run test:e2e` | Cypress en Chrome con servidores automáticos. |
| `npm run cypress:open` | Runner interactivo; requiere `npm start` activo. |
| `npm run cypress:open:production` | Runner contra la compilación; requiere `npm run preview` activo. |
| `npm run lint` | Análisis estático de código y pruebas, sin advertencias. |
| `npm run lint:fix` | Aplica las correcciones automáticas de ESLint. |
| `npm run evidencias` | Verificación completa e informe con capturas. |
| `npm run test:navegadores` | Revisión automatizada complementaria en Chromium, Firefox y WebKit con Playwright. |

Para la revisión complementaria instala sus motores con `npx playwright install chromium firefox webkit`. Para usar otro navegador compatible con Cypress, define `CYPRESS_BROWSER=electron npm run test:e2e`, por ejemplo. `package-lock.json` fija las versiones de las dependencias para `npm ci`.
