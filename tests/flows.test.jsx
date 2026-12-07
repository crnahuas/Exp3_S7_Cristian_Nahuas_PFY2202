import { describe, expect, it, jest } from "@jest/globals";
import { screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, graphql, HttpResponse, delay } from "msw";
import { server } from "./mocks/server.js";
import { renderApp } from "./helpers/renderApp.jsx";

describe("Inicio y catálogo con REST simulado mediante MSW", () => {
  it("busca desde el formulario y combina texto sin tildes con tipo de viaje", async () => {
    renderApp();
    expect(await screen.findAllByRole("article")).toHaveLength(3);
    await userEvent.type(
      screen.getByRole("searchbox", { name: "¿A dónde quieres ir?" }),
      "rio de janeiro",
    );
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Tipo de viaje" }),
      "Playa",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Explorar destinos" }),
    );
    expect(
      await screen.findByRole("link", { name: "Río de Janeiro", exact: true }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(
      screen.getByRole("searchbox", { name: "Buscar destino" }),
    ).toHaveValue("rio de janeiro");
  });

  it("muestra el estado de carga antes de recibir los destinos", async () => {
    server.use(
      http.get("*/api/destinations", async () => {
        await delay(100);
        return HttpResponse.json([]);
      }),
    );
    renderApp("/destinos");
    expect(
      (await screen.findByText("Cargando los destinos…")).closest(
        '[role="status"]',
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", {
        name: "No hay destinos disponibles",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Cargando los destinos…"),
    ).not.toBeInTheDocument();
  });

  it("se recupera de HTTP 500 y vuelve a consultar al pulsar Reintentar", async () => {
    server.use(
      http.get(
        "*/api/destinations",
        () => new HttpResponse(null, { status: 500 }),
        { once: true },
      ),
    );
    renderApp("/destinos");
    expect(await screen.findByRole("alert")).toHaveTextContent("500");
    expect(screen.queryAllByRole("article")).toHaveLength(0);
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findAllByRole("article")).toHaveLength(6);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("distingue un backend vacío y permite consultar nuevamente", async () => {
    server.use(
      http.get("*/api/destinations", () => HttpResponse.json([]), {
        once: true,
      }),
    );
    renderApp("/destinos");
    expect(
      await screen.findByRole("heading", {
        name: "No hay destinos disponibles",
      }),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Volver a consultar" }),
    );
    expect(await screen.findAllByRole("article")).toHaveLength(6);
  });

  it("combina país y orden, comunica búsquedas sin coincidencias y limpia filtros", async () => {
    renderApp("/destinos");
    await screen.findAllByRole("article");
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "País" }),
      "Chile",
    );
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Ordenar por" }),
      "nombre",
    );
    const titles = screen
      .getAllByRole("article")
      .map((article) => within(article).getByRole("heading").textContent);
    expect(titles).toEqual([
      "Puerto Natales",
      "Rapa Nui",
      "San Pedro de Atacama",
    ]);
    await userEvent.type(
      screen.getByRole("searchbox", { name: "Buscar destino" }),
      "sin coincidencias",
    );
    expect(
      await screen.findByRole("heading", {
        name: "No hay destinos que coincidan",
      }),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Ver todos los destinos" }),
    );
    expect(screen.getAllByRole("article")).toHaveLength(6);
    expect(
      screen.getByRole("searchbox", { name: "Buscar destino" }),
    ).toHaveValue("");
  });

  it("explica la falta de destinos también en el inicio", async () => {
    server.use(http.get("*/api/destinations", () => HttpResponse.json([])));
    renderApp();
    expect(
      await screen.findByText(
        "No hay destinos disponibles. Vuelve a consultar en unos momentos.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryAllByRole("article")).toHaveLength(0);
  });
});

describe("Planificación con Apollo y GraphQL simulado mediante MSW", () => {
  it("muestra carga, vuelos recuperados y advertencia cuando fallan solo los hoteles", async () => {
    renderApp("/destinos/cusco?gql=partial");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Parte de la información",
    );
    expect(
      screen.getByRole("button", { name: "Elegir vuelo", exact: true }),
    ).toBeEnabled();
    expect(
      screen.getByRole("heading", { name: "Los hoteles no están disponibles" }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(
      await screen.findByRole("heading", { name: "Patio del Sol" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("muestra estados vacíos para vuelos y hoteles", async () => {
    renderApp("/destinos/cusco?gql=empty");
    expect(
      await screen.findByRole("heading", {
        name: "No hay vuelos para esta selección",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: "No hay hoteles para esta selección",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Elegir vuelo", exact: true }),
    ).not.toBeInTheDocument();
  });

  it("explica un error de transporte GraphQL y se recupera con una nueva respuesta", async () => {
    server.use(
      graphql.query("TravelOptions", () => HttpResponse.error(), {
        once: true,
      }),
    );
    renderApp("/destinos/cusco");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos consultar vuelos y hoteles",
    );
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(
      await screen.findByRole("heading", { name: "Patio del Sol" }),
    ).toBeInTheDocument();
  });

  it("descarta alternativas que pertenecen a otro destino", async () => {
    server.use(
      graphql.query("TravelOptions", () =>
        HttpResponse.json({
          data: {
            travelOptions: {
              id: "incorrecto",
              destinationId: "san-pedro",
              flights: [],
              hotels: [],
            },
          },
        }),
      ),
    );
    renderApp("/destinos/cusco");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "no corresponde a este destino",
    );
    expect(
      screen.queryByRole("complementary", { name: "Resumen de tu viaje" }),
    ).not.toBeInTheDocument();
  });

  it("evita consultar GraphQL cuando la ficha REST no existe", async () => {
    const queried = jest.fn();
    server.use(
      graphql.query("TravelOptions", () => {
        queried();
        return HttpResponse.json({ data: { travelOptions: null } });
      }),
    );
    renderApp("/destinos/no-existe");
    expect(await screen.findByRole("alert")).toHaveTextContent("404");
    expect(queried).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("combobox", { name: "Cambiar destino" }),
    ).not.toBeInTheDocument();
  });

  it("oculta alternativas agotadas y limpia el resumen por selección explícita y por destino", async () => {
    renderApp("/destinos/puerto-natales");
    await screen.findByRole("heading", { name: "Refugio del Fiordo" });
    await userEvent.click(
      screen.getByRole("button", { name: "Elegir vuelo", exact: true }),
    );
    await userEvent.click(
      screen.getAllByRole("button", { name: "Elegir hotel", exact: true })[0],
    );
    const summary = () =>
      screen.getByRole("complementary", { name: "Resumen de tu viaje" });
    expect(within(summary()).getByRole("status")).toHaveTextContent("$373.990");
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Solo opciones disponibles" }),
    );
    expect(
      screen.queryByRole("button", { name: "Sin disponibilidad" }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Limpiar selección" }),
    );
    expect(within(summary()).getByRole("status")).toHaveTextContent(
      "Por definir",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Elegir vuelo", exact: true }),
    );
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Cambiar destino" }),
      "san-pedro",
    );
    await screen.findByRole("heading", { name: "Casa del Desierto" });
    expect(summary()).toHaveTextContent("San Pedro de Atacama");
    expect(within(summary()).getByRole("status")).toHaveTextContent(
      "Por definir",
    );
  });

  it("conserva información del mismo destino si falla la actualización", async () => {
    renderApp("/destinos/cusco");
    await screen.findByRole("heading", { name: "Patio del Sol" });
    server.use(graphql.query("TravelOptions", () => HttpResponse.error()));
    await userEvent.click(
      screen.getByRole("button", { name: "Actualizar opciones" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "información recuperada de este mismo destino",
    );
    expect(
      screen.getByRole("heading", { name: "Patio del Sol" }),
    ).toBeInTheDocument();
  });
});

describe("Navegación accesible", () => {
  it("cierra el menú con Escape y devuelve el foco al botón", async () => {
    renderApp("/como-viajar");
    await screen.findByRole("heading", { level: 1 });
    const button = screen.getByRole("button", { name: "Abrir menú" });
    await userEvent.click(button);
    expect(screen.getByRole("button", { name: "Cerrar menú" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Abrir menú" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Abrir menú" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("navega desde el menú y actualiza foco, enlace activo y título", async () => {
    renderApp("/como-viajar");
    await screen.findByRole("heading", { level: 1 });
    await userEvent.click(screen.getByRole("button", { name: "Abrir menú" }));
    const nav = screen.getByRole("navigation", {
      name: "Navegación principal",
    });
    await userEvent.click(
      within(nav).getByRole("link", { name: "Destinos", exact: true }),
    );
    await screen.findAllByRole("article");
    expect(
      within(nav).getByRole("link", { name: "Destinos", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("main")).toHaveFocus();
    await waitFor(() => expect(document.title).toBe("Destinos · Rumbo"));
    expect(screen.getByRole("button", { name: "Abrir menú" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });
});
