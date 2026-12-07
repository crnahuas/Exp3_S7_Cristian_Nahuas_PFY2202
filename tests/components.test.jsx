import { describe, expect, it, jest } from "@jest/globals";
import { render, screen, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import FlightCard from "../src/components/FlightCard.jsx";
import HotelCard from "../src/components/HotelCard.jsx";
import TripSummary from "../src/components/TripSummary.jsx";
import RequestState from "../src/components/RequestState.jsx";
import TravelImage from "../src/components/TravelImage.jsx";
import { destinations, travelOptions } from "../src/mocks/data.js";

const destination = destinations.find((item) => item.id === "puerto-natales");
const flight = travelOptions[destination.id].flights.find(
  (item) => item.availableSeats > 0,
);
const hotel = travelOptions[destination.id].hotels.find(
  (item) => item.availableRooms > 0,
);

describe("Tarjetas de alternativas", () => {
  it("selecciona un vuelo disponible mediante teclado", async () => {
    const onSelect = jest.fn();
    render(<FlightCard flight={flight} selected={false} onSelect={onSelect} />);
    const button = screen.getByRole("button", {
      name: "Elegir vuelo",
      exact: true,
    });
    button.focus();
    await userEvent.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(button).toHaveAttribute("aria-pressed", "false");
  });

  it.each([
    ["vuelo", FlightCard, "flight", { ...flight, availableSeats: 0 }],
    ["hotel", HotelCard, "hotel", { ...hotel, availableRooms: 0 }],
  ])("bloquea un %s sin disponibilidad", async (_, Card, prop, item) => {
    const onSelect = jest.fn();
    render(<Card {...{ [prop]: item }} selected={false} onSelect={onSelect} />);
    const button = screen.getByRole("button", { name: "Sin disponibilidad" });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("identifica el hotel elegido y permite cambiar la selección", async () => {
    const onSelect = jest.fn();
    render(<HotelCard hotel={hotel} selected onSelect={onSelect} />);
    const button = screen.getByRole("button", { name: "Hotel elegido" });
    expect(button).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(button);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});

describe("Resumen del viaje", () => {
  it("muestra las selecciones pendientes sin inventar un precio", () => {
    render(<TripSummary destination={destination} clear={jest.fn()} />);
    expect(screen.getByRole("status")).toHaveTextContent("Por definir");
    expect(
      screen.queryByRole("button", { name: "Limpiar selección" }),
    ).not.toBeInTheDocument();
  });

  it("muestra el subtotal cuando únicamente se ha elegido el vuelo", () => {
    render(
      <TripSummary
        destination={destination}
        flight={flight}
        clear={jest.fn()}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Subtotal seleccionado",
    );
    expect(screen.getByRole("status")).toHaveTextContent("$128.990");
  });

  it("suma vuelo y cinco noches y ofrece limpiar la selección", async () => {
    const clear = jest.fn();
    render(
      <TripSummary
        destination={destination}
        flight={flight}
        hotel={hotel}
        clear={clear}
      />,
    );
    const summary = screen.getByRole("complementary", {
      name: "Resumen de tu viaje",
    });
    expect(within(summary).getByRole("status")).toHaveTextContent(
      "Total estimado$373.990",
    );
    expect(summary).toHaveTextContent("5 noches");
    await userEvent.click(
      screen.getByRole("button", { name: "Limpiar selección" }),
    );
    expect(clear).toHaveBeenCalledTimes(1);
  });
});

describe("Estados de una solicitud", () => {
  function show(resource) {
    return render(
      <MemoryRouter>
        <RequestState resource={resource} label="los destinos" />
      </MemoryRouter>,
    );
  }

  it("anuncia la carga", () => {
    show({ isFetching: true });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Cargando los destinos",
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("explica el fallo, informa de datos conservados y ejecuta el reintento", async () => {
    const retry = jest.fn();
    show({
      isError: true,
      error: new Error("Servicio temporalmente caído"),
      hasFallback: true,
      retry,
    });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Servicio temporalmente caído",
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "información recuperada de este mismo destino",
    );
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "Ver destinos" })).toHaveAttribute(
      "href",
      "/destinos",
    );
  });

  it("impide reintentos duplicados durante una nueva carga", () => {
    show({
      isFetching: true,
      isError: true,
      error: new Error("Fallo"),
      retry: jest.fn(),
    });
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeDisabled();
  });
});

describe("Fotografías", () => {
  it("recupera una imagen cuando cambia su URL después de un fallo", () => {
    const { rerender } = render(
      <TravelImage src="images/rota.webp" alt="Paisaje de prueba" />,
    );
    fireEvent.error(screen.getByRole("img"));
    expect(screen.getByRole("img")).toHaveTextContent("Imagen no disponible");
    rerender(<TravelImage src="images/rio.webp" alt="Paisaje de prueba" />);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/images/rio.webp");
  });
});
