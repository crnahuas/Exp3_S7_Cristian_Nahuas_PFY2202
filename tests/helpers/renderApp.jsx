import { afterEach } from "@jest/globals";
import { render, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { ApolloProvider } from "@apollo/client/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createApolloClient } from "../../src/services/apollo.js";
import { createQueryClient } from "../../src/services/queryClient.js";
import App from "../../src/App.jsx";

const clients = [];
afterEach(() => {
  cleanup();
  for (const { apollo, queries } of clients.splice(0)) {
    apollo.stop();
    queries.clear();
  }
});

// Cada caso empieza con cachés propias y las mismas dependencias que la app.
export function renderApp(route = "/", extra) {
  const apollo = createApolloClient();
  const queries = createQueryClient();
  clients.push({ apollo, queries });
  const result = render(
    <QueryClientProvider client={queries}>
      <ApolloProvider client={apollo}>
        <MemoryRouter initialEntries={[route]}>
          <App />
          {extra}
        </MemoryRouter>
      </ApolloProvider>
    </QueryClientProvider>,
  );
  return { ...result, apollo, queries };
}
