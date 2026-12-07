import { afterEach, describe, expect, it } from "@jest/globals";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { graphql, HttpResponse } from "msw";
import { createApolloClient, TRAVEL_OPTIONS } from "../src/services/apollo.js";
import { addDays } from "../src/utils/format.js";
import { validateOptions } from "../src/services/validators.js";
import { travelOptions } from "../src/mocks/data.js";
import { renderApp } from "./helpers/renderApp.jsx";
import { server } from "./mocks/server.js";

const clients = [];
function client() {
  const apollo = createApolloClient();
  clients.push(apollo);
  return apollo;
}
afterEach(() => clients.splice(0).forEach((item) => item.stop()));

describe("Estadía configurable mediante GraphQL y MSW", () => {
  it.each([
    [1, "2027-01-20"],
    [7, "2027-01-26"],
    [14, "2027-02-02"],
  ])(
    "consulta %i noches y entrega vuelos y hoteles con salida %s",
    async (nights, end) => {
      const result = await client().query({
        query: TRAVEL_OPTIONS,
        variables: {
          destinationId: "puerto-natales",
          departureDate: "2027-01-19",
          nights,
        },
      });
      const options = result.data.travelOptions;
      expect(options.flights).toHaveLength(1);
      expect(options.hotels).toHaveLength(3);
      expect(
        options.flights.every(
          (item) =>
            item.departureDate === "2027-01-19" && item.returnDate === end,
        ),
      ).toBe(true);
      expect(
        options.hotels.every(
          (item) => item.checkIn === "2027-01-19" && item.checkOut === end,
        ),
      ).toBe(true);
      expect(
        validateOptions(options, "puerto-natales", {
          departureDate: "2027-01-19",
          nights,
        }),
      ).toBe(true);
    },
  );

  it.each([0, -1, 15, null])(
    "rechaza una duración inválida %s desde el backend",
    async (nights) => {
      await expect(
        client().query({
          query: TRAVEL_OPTIONS,
          variables: { destinationId: "cusco", nights },
        }),
      ).rejects.toThrow("1 a 14 noches");
    },
  );

  it("rechaza una fecha sin alternativas", async () => {
    await expect(
      client().query({
        query: TRAVEL_OPTIONS,
        variables: {
          destinationId: "cusco",
          departureDate: "2027-01-31",
          nights: 3,
        },
      }),
    ).rejects.toThrow("fecha de salida no está disponible");
  });

  it("mantiene fechas y datos independientes en caché al alternar duraciones", async () => {
    const apollo = client();
    const five = {
      destinationId: "cusco",
      departureDate: "2027-01-12",
      nights: 5,
    };
    await apollo.query({ query: TRAVEL_OPTIONS, variables: five });
    await apollo.query({
      query: TRAVEL_OPTIONS,
      variables: { ...five, nights: 7 },
    });
    const cached = apollo.readQuery({ query: TRAVEL_OPTIONS, variables: five });
    expect(cached.travelOptions.flights[0].returnDate).toBe("2027-01-17");
    expect(cached.travelOptions.hotels[0].checkOut).toBe("2027-01-17");
    expect(travelOptions.cusco.hotels[0].checkOut).toBe("2027-01-17");
  });

  it("rechaza respuestas de otra estadía aunque el destino sea correcto", () => {
    expect(validateOptions(travelOptions.cusco, "cusco", { nights: 7 })).toBe(
      false,
    );
    expect(
      validateOptions(travelOptions.cusco, "cusco", {
        departureDate: "2027-01-19",
      }),
    ).toBe(false);
  });

  it("calcula fechas de calendario al cruzar de mes y durante el cambio de hora", () => {
    expect(addDays("2027-01-19", 14)).toBe("2027-02-02");
    expect(addDays("2028-02-28", 2)).toBe("2028-03-01");
    expect(addDays("2027-03-13", 2)).toBe("2027-03-15");
  });
});

describe("Selección de noches en el planificador", () => {
  it.each([
    [1, "$177.990"],
    [7, "$471.990"],
    [14, "$814.990"],
  ])("calcula el total de %i noches: %s", async (nights, total) => {
    renderApp("/destinos/puerto-natales");
    await screen.findByRole("heading", { name: "Refugio del Fiordo" });
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Duración de la estadía" }),
      String(nights),
    );
    await screen.findByRole("heading", { name: "Refugio del Fiordo" });
    await userEvent.click(
      screen.getByRole("button", { name: "Elegir vuelo", exact: true }),
    );
    await userEvent.click(
      screen.getAllByRole("button", { name: "Elegir hotel", exact: true })[0],
    );
    const summary = screen.getByRole("complementary", {
      name: "Resumen de tu viaje",
    });
    expect(within(summary).getByRole("status")).toHaveTextContent(total);
    expect(summary).toHaveTextContent(
      `${nights} ${nights === 1 ? "noche" : "noches"} · $49.000 por noche`,
    );
  });

  it("limpia la selección y sincroniza la fecha al cambiar la duración", async () => {
    renderApp("/destinos/puerto-natales");
    await screen.findByRole("heading", { name: "Refugio del Fiordo" });
    await userEvent.click(
      screen.getByRole("button", { name: "Elegir vuelo", exact: true }),
    );
    await userEvent.click(
      screen.getAllByRole("button", { name: "Elegir hotel", exact: true })[0],
    );
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Duración de la estadía" }),
      "7",
    );
    const summary = await screen.findByRole("complementary", {
      name: "Resumen de tu viaje",
    });
    expect(within(summary).getByRole("status")).toHaveTextContent(
      "Por definir",
    );
    expect(
      screen.queryByRole("button", { name: "Vuelo elegido" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Regreso y salida del hotel:", { exact: false }),
    ).toHaveTextContent("19 ene 2027");
  });

  it("evita mostrar datos de cinco noches si falla la consulta para siete", async () => {
    renderApp("/destinos/cusco");
    await screen.findByRole("heading", { name: "Patio del Sol" });
    server.use(graphql.query("TravelOptions", () => HttpResponse.error()));
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Duración de la estadía" }),
      "7",
    );
    await screen.findByRole("alert");
    expect(
      screen.queryByRole("heading", { name: "Patio del Sol" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("complementary", { name: "Resumen de tu viaje" }),
    ).not.toBeInTheDocument();
  });
});
