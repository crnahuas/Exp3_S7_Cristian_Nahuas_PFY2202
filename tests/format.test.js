import { describe, expect, it } from "@jest/globals";
import {
  formatPrice,
  normalize,
  formatDate,
  nightsBetween,
} from "../src/utils/format.js";

describe("Cálculos y presentación del viaje", () => {
  it.each([
    [0, "$0"],
    [128990, "$128.990"],
    [373990, "$373.990"],
  ])("presenta %i pesos chilenos sin decimales", (value, expected) =>
    expect(formatPrice(value)).toBe(expected),
  );
  it("normaliza mayúsculas y tildes para la búsqueda", () => {
    expect(normalize("RÍO DE JANEIRO")).toBe("rio de janeiro");
  });
  it("calcula noches al cambiar de mes y durante un año bisiesto", () => {
    expect(nightsBetween("2027-01-12", "2027-01-17")).toBe(5);
    expect(nightsBetween("2028-02-28", "2028-03-01")).toBe(2);
  });
  it("presenta el día de calendario sin retroceder por la zona horaria", () => {
    expect(formatDate("2027-01-12")).toMatch(/^12\s/);
    expect(formatDate("2027-01-12")).toContain("2027");
  });
});
