import { buildSchema, GraphQLError } from "graphql";
import { travelOptions } from "./data.js";
import { addDays } from "../utils/format.js";

export const schema = buildSchema(`
  type Flight {
    id: ID! destinationId: ID! airline: String! origin: String! arrival: String!
    departureDate: String! returnDate: String! departureTime: String! arrivalTime: String!
    duration: String! stops: Int! price: Int! currency: String! availableSeats: Int!
  }
  type Hotel {
    id: ID! destinationId: ID! name: String! area: String! stars: Int!
    pricePerNight: Int! currency: String! availableRooms: Int!
    checkIn: String! checkOut: String! amenities: [String!]!
  }
  type TravelOptions { id: ID! destinationId: ID! flights: [Flight!] hotels: [Hotel!] }
  type Query { travelOptions(destinationId: ID!, departureDate: String, nights: Int = 5): TravelOptions }
`);

export function createResolvers(scenario = "normal") {
  return {
    travelOptions({ destinationId, departureDate, nights = 5 }) {
      const original = travelOptions[destinationId];
      if (!original)
        throw new GraphQLError("El destino solicitado no existe.", {
          extensions: { code: "NOT_FOUND" },
        });
      if (!Number.isInteger(nights) || nights < 1 || nights > 14)
        throw new GraphQLError("La estadía debe ser de 1 a 14 noches.", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      if (
        departureDate != null &&
        !original.flights.some((item) => item.departureDate === departureDate)
      )
        throw new GraphQLError("La fecha de salida no está disponible.", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      // IDs independientes impiden que la caché de otra estadía cambie estas fechas.
      const idForStay = (id) => (nights === 5 ? id : `${id}-${nights}n`);
      const result = {
        ...original,
        id: `${original.id}-${departureDate || "todas"}-${nights}n`,
        flights: original.flights
          .filter(
            (item) =>
              departureDate == null || item.departureDate === departureDate,
          )
          .map((item) => ({
            ...item,
            id: idForStay(item.id),
            returnDate: addDays(item.departureDate, nights),
          })),
        hotels: original.hotels
          .filter(
            (item) => departureDate == null || item.checkIn === departureDate,
          )
          .map((item) => ({
            ...item,
            id: idForStay(item.id),
            checkOut: addDays(item.checkIn, nights),
          })),
      };
      if (scenario === "empty") return { ...result, flights: [], hotels: [] };
      if (scenario === "graphql")
        throw new GraphQLError(
          "No pudimos consultar las alternativas de viaje.",
          { extensions: { code: "SERVICE_UNAVAILABLE" } },
        );
      if (scenario === "partial")
        return {
          ...result,
          hotels: () => {
            throw new GraphQLError(
              "El servicio de hoteles está temporalmente ocupado.",
              { extensions: { code: "SERVICE_UNAVAILABLE" } },
            );
          },
        };
      return result;
    },
  };
}
