import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { screen, waitFor } from "@testing-library/react";
import { createRoot } from "react-dom/client";
import { worker } from "../src/mocks/browser.js";

jest.mock("react-dom/client", () => ({ createRoot: jest.fn() }));
jest.mock("../src/mocks/browser.js", () => ({ worker: { start: jest.fn() } }));

const initialFlag = process.env.VITE_ENABLE_MOCKS;
let render;
beforeEach(() => {
  document.body.innerHTML = '<div id="root"></div>';
  render = jest.fn();
  createRoot.mockReturnValue({ render });
  worker.start.mockResolvedValue(undefined);
  delete process.env.VITE_ENABLE_MOCKS;
});
afterEach(() => {
  if (initialFlag === undefined) delete process.env.VITE_ENABLE_MOCKS;
  else process.env.VITE_ENABLE_MOCKS = initialFlag;
  document.body.replaceChildren();
});

describe("Inicio de la aplicación", () => {
  it("espera a MSW antes de montar React para evitar llamadas sin interceptar", async () => {
    let ready;
    worker.start.mockImplementation(
      () =>
        new Promise((resolve) => {
          ready = resolve;
        }),
    );
    await jest.isolateModulesAsync(() => import("../src/main.jsx"));
    expect(worker.start).toHaveBeenCalledWith(
      expect.objectContaining({
        serviceWorker: { url: "/mockServiceWorker.js" },
      }),
    );
    expect(render).not.toHaveBeenCalled();
    ready();
    await waitFor(() => expect(render).toHaveBeenCalledTimes(1));
    expect(createRoot).toHaveBeenCalledWith(document.getElementById("root"));
  });

  it("presenta una alerta y una opción de recarga si no puede iniciar MSW", async () => {
    worker.start.mockRejectedValue(
      new Error("Registro de Service Worker fallido"),
    );
    await jest.isolateModulesAsync(() => import("../src/main.jsx"));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos iniciar el servicio de viajes",
    );
    expect(
      screen.getByRole("button", { name: "Volver a cargar" }),
    ).toBeEnabled();
    expect(render).not.toHaveBeenCalled();
  });

  it("permite iniciar con servicios externos cuando se desactivan los mocks", async () => {
    process.env.VITE_ENABLE_MOCKS = "false";
    await jest.isolateModulesAsync(() => import("../src/main.jsx"));
    await waitFor(() => expect(render).toHaveBeenCalledTimes(1));
    expect(worker.start).not.toHaveBeenCalled();
  });
});
