describe("Rumbo: recorridos E2E con REST, Apollo y MSW", () => {
  it("01 - Busca desde Inicio y consulta vuelos y hoteles del destino", () => {
    cy.visit("/");
    cy.findAllByRole("article").should("have.length", 3);
    cy.findByRole("searchbox", { name: "¿A dónde quieres ir?" }).type("rio de janeiro");
    cy.findByRole("combobox", { name: "Tipo de viaje" }).select("Playa");
    cy.findByRole("button", { name: "Explorar destinos" }).click();
    cy.findAllByRole("article").should("have.length", 1);
    cy.findByRole("link", { name: "Río de Janeiro", exact: true }).click();
    cy.findByRole("heading", { level: 1, name: "Río de Janeiro" }).should("be.visible");
    cy.findByRole("heading", { name: "Casa Ipanema" }).should("exist");
    cy.findByRole("button", { name: "Elegir vuelo", exact: true }).should("be.enabled");
    cy.title().should("eq", "Río de Janeiro · Rumbo");
    cy.get("summary").should("contain.text", "Probar estados de GraphQL");
  });

  it("02 - Combina filtros y conserva la búsqueda al volver del detalle", () => {
    cy.visit("/#/destinos?source=cypress");
    cy.findAllByRole("article").should("have.length", 6);
    cy.findByRole("combobox", { name: "País" }).select("Chile");
    cy.findByRole("combobox", { name: "Ordenar por" }).select("nombre");
    cy.findAllByRole("article").find("h3").should(($headings) => {
      expect([...$headings].map((heading) => heading.textContent)).to.deep.equal([
        "Puerto Natales", "Rapa Nui", "San Pedro de Atacama",
      ]);
    });
    cy.findByRole("searchbox", { name: "Buscar destino" }).type("atacama");
    cy.hash().should("include", "q=atacama").and("include", "source=cypress");
    cy.findByRole("link", { name: "San Pedro de Atacama", exact: true }).click();
    cy.findByRole("heading", { name: "Casa del Desierto" }).should("exist");
    cy.go("back");
    cy.findByRole("searchbox", { name: "Buscar destino" }).should("have.value", "atacama");
    cy.findAllByRole("article").should("have.length", 1);
    cy.findByRole("button", { name: "Limpiar filtros" }).click();
    cy.findAllByRole("article").should("have.length", 6);
    cy.hash().should("include", "source=cypress").and("not.include", "q=");
  });

  it("03 - Selecciona vuelo y hotel, calcula el total y excluye agotados", () => {
    cy.visit("/#/destinos/puerto-natales");
    cy.findByRole("heading", { name: "Refugio del Fiordo" }).should("exist");
    cy.findAllByRole("button", { name: "Sin disponibilidad" }).each(($button) => {
      cy.wrap($button).should("be.disabled");
    });
    cy.elegirViaje();
    cy.verResumen().should("contain.text", "$373.990");
    cy.findByRole("checkbox", { name: "Solo opciones disponibles" }).check();
    cy.findByRole("button", { name: "Sin disponibilidad" }).should("not.exist");
    cy.verResumen().scrollIntoView();
    cy.verResumen().should("contain.text", "$373.990");
  });

  it("04 - Cambia estadía, fecha y destino sin reutilizar selecciones anteriores", () => {
    cy.visit("/#/destinos/puerto-natales");
    cy.findByRole("heading", { name: "Refugio del Fiordo" }).should("exist");
    cy.elegirViaje();
    cy.verResumen().should("contain.text", "$373.990");
    cy.findByRole("combobox", { name: "Duración de la estadía" }).select("7");
    cy.verResumen().should("contain.text", "Por definir");
    cy.findByRole("button", { name: "Vuelo elegido" }).should("not.exist");
    cy.contains("Regreso y salida del hotel:").should("contain.text", "19 ene");
    cy.elegirViaje();
    cy.verResumen().should("contain.text", "$471.990").and("contain.text", "7 noches");
    cy.screenshot("04-estadia-siete-noches", { capture: "runner", overwrite: true });
    cy.findByRole("combobox", { name: "Salidas disponibles" }).select("2027-01-19");
    cy.verResumen().should("contain.text", "Por definir");
    cy.findByRole("combobox", { name: "Cambiar destino" }).select("san-pedro");
    cy.findByRole("heading", { name: "Casa del Desierto" }).should("exist");
    cy.findByRole("heading", { name: "Refugio del Fiordo" }).should("not.exist");
    cy.verResumen().should("contain.text", "San Pedro de Atacama").and("contain.text", "Por definir");
  });

  it("05 - Muestra un error REST y recupera el catálogo al reintentar", () => {
    cy.visit("/#/destinos?rest=500");
    cy.findByRole("alert").should("contain.text", "500");
    cy.findByRole("article").should("not.exist");
    cy.screenshot("05-error-rest", { capture: "runner", overwrite: true });
    cy.findByRole("button", { name: "Reintentar" }).click();
    cy.findAllByRole("article").should("have.length", 6);
    cy.findByRole("alert").should("not.exist");
    cy.hash().should("not.include", "rest=");
  });

  it("06 - Recupera un error GraphQL y permite usar los vuelos de una respuesta parcial", () => {
    cy.visit("/#/destinos/cusco?gql=graphql");
    cy.findByRole("alert").should("contain.text", "No pudimos consultar");
    cy.findByRole("button", { name: "Reintentar" }).click();
    cy.findByRole("heading", { name: "Patio del Sol" }).should("exist");
    cy.contains("summary", "Probar estados de GraphQL").click();
    cy.findByRole("combobox", { name: "Respuesta de GraphQL" }).select("partial");
    cy.findByRole("alert").should("contain.text", "Parte de la información");
    cy.findByRole("heading", { name: "Los hoteles no están disponibles" }).should("exist");
    cy.findByRole("button", { name: "Elegir vuelo", exact: true }).click();
    cy.verResumen().should("contain.text", "Subtotal seleccionado").and("contain.text", "$214.990");
    cy.screenshot("06-datos-parciales", { capture: "runner", overwrite: true });
    cy.findByRole("button", { name: "Reintentar" }).click();
    cy.findByRole("heading", { name: "Patio del Sol" }).should("exist");
    cy.findByRole("alert").should("not.exist");
  });

  it("07 - Navega en móvil, cierra el menú con Escape y planifica sin desbordamiento", () => {
    cy.viewport(390, 844);
    cy.visit("/");
    cy.findAllByRole("article").should("have.length", 3);
    cy.findByRole("button", { name: "Abrir menú" }).click();
    cy.findByRole("button", { name: "Cerrar menú" }).trigger("keydown", { key: "Escape" });
    cy.findByRole("button", { name: "Abrir menú" }).should("have.focus").and("have.attr", "aria-expanded", "false");
    cy.findByRole("button", { name: "Abrir menú" }).click();
    cy.findByRole("navigation", { name: "Navegación principal" }).within(() => {
      cy.findByRole("link", { name: "Destinos", exact: true }).click();
    });
    cy.findByRole("main").should("have.focus");
    cy.findAllByRole("article").should("have.length", 6);
    cy.findByRole("link", { name: "Cusco", exact: true }).click();
    cy.findByRole("heading", { name: "Patio del Sol" }).should("exist");
    cy.elegirViaje();
    cy.document().its("documentElement.scrollWidth").should("be.lte", 390);
    cy.verResumen().scrollIntoView();
    cy.verResumen().should("contain.text", "Total estimado");
  });

  it("08 - Explica destinos y rutas inexistentes y permite volver al catálogo", () => {
    cy.visit("/#/destinos/no-existe");
    cy.findByRole("alert").should("contain.text", "404");
    cy.findByRole("combobox", { name: "Cambiar destino" }).should("not.exist");
    cy.visit("/#/ruta-no-existe");
    cy.findByRole("heading", { level: 1 }).should("contain.text", "Página no encontrada");
    cy.findByRole("link", { name: "Explorar destinos", exact: true }).click();
    cy.findAllByRole("article").should("have.length", 6);
    cy.findByRole("main").should("have.focus");
  });

  it("09 - Distingue carga lenta, catálogo vacío y búsqueda sin coincidencias", () => {
    cy.visit("/#/destinos?rest=slow");
    cy.contains("Cargando los destinos").should("be.visible");
    cy.findAllByRole("article").should("have.length", 6);
    cy.contains("summary", "Probar estados de REST").click();
    cy.findByRole("combobox", { name: "Respuesta de REST" }).select("empty");
    cy.findByRole("heading", { name: "No hay destinos disponibles" }).should("exist");
    cy.findByRole("article").should("not.exist");
    cy.findByRole("combobox", { name: "Respuesta de REST" }).select("normal");
    cy.findAllByRole("article").should("have.length", 6);
    cy.findByRole("searchbox", { name: "Buscar destino" }).type("sin coincidencias");
    cy.findByRole("heading", { name: "No hay destinos que coincidan" }).should("exist");
    cy.findByRole("button", { name: "Ver todos los destinos" }).click();
    cy.findAllByRole("article").should("have.length", 6);
  });
});
