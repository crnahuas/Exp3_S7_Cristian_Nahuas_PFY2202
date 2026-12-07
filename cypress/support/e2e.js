import "@testing-library/cypress/add-commands";

// La captura incluye el runner de Cypress y la aplicación tras las aserciones.
afterEach(function () {
  const name = this.currentTest.title.replace(/[^\p{L}\p{N}-]+/gu, "-");
  cy.screenshot(`${name}-aplicacion`, { capture: "fullPage", overwrite: true });
  cy.screenshot(name, { capture: "runner", overwrite: true });
});

Cypress.Commands.add("verResumen", () =>
  cy.findByRole("complementary", { name: "Resumen de tu viaje" }),
);
Cypress.Commands.add("elegirViaje", () => {
  cy.findByRole("button", { name: "Elegir vuelo", exact: true }).click();
  cy.findAllByRole("button", { name: "Elegir hotel", exact: true }).first().click();
});
