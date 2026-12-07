import { nightsBetween } from "../utils/format.js";

const text = (value) => typeof value === "string" && value.trim().length > 0;
const amount = (value) => Number.isSafeInteger(value) && value >= 0;
const date = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  // Date normaliza fechas como 31 de febrero; el contrato debe rechazarlas.
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
};
const time = (value) =>
  typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const texts = (value) => Array.isArray(value) && value.every(text);
export const isDestination = (item) =>
  item != null &&
  [
    item.id,
    item.name,
    item.country,
    item.category,
    item.region,
    item.airport,
    item.image,
    item.description,
    item.bestSeason,
    item.recommendedDays,
    item.tip,
  ].every(text) &&
  texts(item.activities);
export const isDestinationList = (data) =>
  Array.isArray(data) && data.every(isDestination);
export const isFlight = (item) =>
  item != null &&
  [
    item.id,
    item.destinationId,
    item.airline,
    item.origin,
    item.arrival,
    item.duration,
  ].every(text) &&
  item.currency === "CLP" &&
  amount(item.price) &&
  amount(item.availableSeats) &&
  amount(item.stops) &&
  date(item.departureDate) &&
  date(item.returnDate) &&
  item.returnDate > item.departureDate &&
  time(item.departureTime) &&
  time(item.arrivalTime);
export const isHotel = (item) =>
  item != null &&
  [item.id, item.destinationId, item.name, item.area].every(text) &&
  item.currency === "CLP" &&
  amount(item.pricePerNight) &&
  amount(item.availableRooms) &&
  Number.isInteger(item.stars) &&
  item.stars >= 1 &&
  item.stars <= 5 &&
  date(item.checkIn) &&
  date(item.checkOut) &&
  item.checkOut > item.checkIn &&
  texts(item.amenities);
export function validateOptions(
  data,
  destinationId,
  { departureDate, nights } = {},
) {
  if (!data || data.destinationId !== destinationId) return false;
  return [
    [data.flights, isFlight, "departureDate", "returnDate"],
    [data.hotels, isHotel, "checkIn", "checkOut"],
  ].every(
    ([list, validate, start, end]) =>
      list === null ||
      (Array.isArray(list) &&
        list.every(
          (item) =>
            validate(item) &&
            item.destinationId === destinationId &&
            (departureDate == null || item[start] === departureDate) &&
            (nights == null ||
              nightsBetween(item[start], item[end]) === nights),
        )),
  );
}
