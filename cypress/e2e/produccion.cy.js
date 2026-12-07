describe("Rumbo compilado para producción", () => {
  it("10 - Recarga el detalle, limpia selecciones e ignora parámetros de desarrollo", () => {
    cy.visit("/#/destinos/puerto-natales?rest=500&gql=partial");
    cy.findByRole("heading", { name: "Refugio del Fiordo" }).should("exist");
    cy.contains("summary", "Probar estados").should("not.exist");
    cy.findByRole("alert").should("not.exist");
    cy.elegirViaje();
    cy.verResumen().should("contain.text", "$373.990");
    cy.reload();
    cy.findByRole("heading", { name: "Refugio del Fiordo" }).should("exist");
    cy.verResumen().should("contain.text", "Por definir");
    cy.findByRole("button", { name: "Vuelo elegido" }).should("not.exist");
  });
});
