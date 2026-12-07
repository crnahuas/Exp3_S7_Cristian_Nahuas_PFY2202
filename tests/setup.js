import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  jest,
} from "@jest/globals";
import "@testing-library/jest-dom";
import { cleanup } from "@testing-library/react";
import { server } from "./mocks/server.js";
const unhandled = [];
beforeAll(() =>
  server.listen({
    onUnhandledRequest(request, print) {
      unhandled.push(`${request.method} ${request.url}`);
      print.error();
    },
  }),
);
beforeEach(() => {
  window.scrollTo = jest.fn();
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
  jest.restoreAllMocks();
  // Una petición sin mock falla aunque la aplicación capture el error de red.
  const pending = unhandled.splice(0);
  expect(pending).toEqual([]);
});
afterAll(() => server.close());
