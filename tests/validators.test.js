import { describe, expect, it } from "@jest/globals";
import {
  isDestination,
  isDestinationList,
  isFlight,
  isHotel,
  validateOptions,
} from "../src/services/validators.js";
import { destinations, travelOptions } from "../src/mocks/data.js";

const options = travelOptions["puerto-natales"];
const flight = options.flights[0];
const hotel = options.hotels[0];

describe("Contratos de datos recibidos del backend", () => {
  it("admite destinos completos y listados vacíos", () => {
    expect(isDestination(destinations[0])).toBe(true);
    expect(isDestinationList([])).toBe(true);
  });

  it.each([
    null,
    {},
    { ...destinations[0], country: " " },
    { ...destinations[0], activities: [null] },
  ])("rechaza una ficha incompleta o inválida %#", (item) =>
    expect(isDestination(item)).toBe(false),
  );

  it.each([
    ["precio negativo", { price: -1 }],
    ["precio decimal", { price: 123.5 }],
    ["precio como texto", { price: "128990" }],
    ["moneda distinta a CLP", { currency: "USD" }],
    ["asientos negativos", { availableSeats: -2 }],
    ["regreso anterior a la salida", { returnDate: "2027-01-10" }],
    [
      "fecha inexistente",
      { departureDate: "2027-02-31", returnDate: "2027-03-10" },
    ],
    ["hora inexistente", { departureTime: "25:90" }],
  ])("rechaza un vuelo con %s", (_, changes) => {
    expect(isFlight({ ...flight, ...changes })).toBe(false);
  });

  it.each([
    ["precio negativo", { pricePerNight: -1 }],
    ["estrellas fuera de rango", { stars: 6 }],
    ["habitaciones fraccionarias", { availableRooms: 1.5 }],
    ["salida igual al ingreso", { checkOut: hotel.checkIn }],
    ["fecha inexistente", { checkIn: "2027-02-29", checkOut: "2027-03-05" }],
    ["servicios inválidos", { amenities: [""] }],
  ])("rechaza un hotel con %s", (_, changes) => {
    expect(isHotel({ ...hotel, ...changes })).toBe(false);
  });

  it("admite fechas bisiestas y horarios de 24 horas válidos", () => {
    expect(
      isFlight({
        ...flight,
        departureDate: "2028-02-29",
        returnDate: "2028-03-05",
        departureTime: "00:00",
        arrivalTime: "23:59",
      }),
    ).toBe(true);
  });

  it("acepta respuestas parciales y rechaza opciones de otro destino", () => {
    expect(
      validateOptions({ ...options, hotels: null }, "puerto-natales"),
    ).toBe(true);
    expect(
      validateOptions(
        { ...options, flights: [{ ...flight, destinationId: "cusco" }] },
        "puerto-natales",
      ),
    ).toBe(false);
    expect(
      validateOptions({ ...options, hotels: undefined }, "puerto-natales"),
    ).toBe(false);
  });
});
