import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from './mocks/server.js';
import { createQueryClient } from '../src/services/queryClient.js';
import { useResource } from '../src/hooks/useResource.js';
import { useDestinations } from '../src/hooks/useDestinations.js';
import { useDemoScenario } from '../src/dev/useDemoScenario.js';
import DevelopmentControls from '../src/dev/ServiceControls.jsx';
import { isDestinationList } from '../src/services/validators.js';

const clients = [];
function wrapper(route = '/destinos') {
  const client = createQueryClient();
  clients.push(client);
  return function Providers({ children }) {
    return <QueryClientProvider client={client}><MemoryRouter initialEntries={[route]}>{children}</MemoryRouter></QueryClientProvider>;
  };
}
afterEach(() => clients.splice(0).forEach((client) => client.clear()));

describe('Hooks REST y conservación de caché', () => {
  it('no consulta un recurso deshabilitado y lo carga al habilitarlo', async () => {
    const called = jest.fn();
    server.use(http.get('*/api/destinations', () => { called(); return HttpResponse.json([]); }));
    const { result, rerender } = renderHook(({ enabled }) => useResource('destinations', { validate: isDestinationList, enabled }), { initialProps: { enabled: false }, wrapper: wrapper() });
    expect(result.current.isFetching).toBe(false);
    expect(called).not.toHaveBeenCalled();
    rerender({ enabled: true });
    await waitFor(() => expect(result.current.data).toEqual([]));
    expect(called).toHaveBeenCalledTimes(1);
  });
  it('conserva el catálogo correcto cuando una nueva consulta falla y permite recuperarlo', async () => {
    const { result, rerender } = renderHook(({ scenario }) => useResource('destinations', { validate: isDestinationList, scenario }), { initialProps: { scenario: 'normal' }, wrapper: wrapper() });
    await waitFor(() => expect(result.current.data).toHaveLength(6));
    const original = result.current.data;
    rerender({ scenario: '500' });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.hasFallback).toBe(true);
    expect(result.current.data).toBe(original);
    rerender({ scenario: 'normal' });
    await waitFor(() => expect(result.current.isError).toBe(false));
    expect(result.current.hasFallback).toBe(false);
    expect(result.current.data).toHaveLength(6);
  });
  it('consulta sin opciones y vuelve a pedir los destinos mediante retry', async () => {
    const called = jest.fn();
    server.use(http.get('*/api/destinations', () => { called(); return HttpResponse.json([]); }));
    const { result } = renderHook(() => useDestinations(), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.data).toEqual([]));
    await act(async () => { await result.current.retry(); });
    await waitFor(() => expect(called).toHaveBeenCalledTimes(2));
  });
});

describe('Escenarios y herramientas de desarrollo', () => {
  it('rechaza escenarios desconocidos y conserva los filtros al activar o limpiar un escenario', async () => {
    const { result } = renderHook(() => ({ ...useDemoScenario('rest'), location: useLocation() }), { wrapper: wrapper('/destinos?q=cusco&rest=desconocido') });
    expect(result.current.scenario).toBe('normal');
    act(() => result.current.changeScenario('no-permitido'));
    expect(result.current.location.search).toBe('?q=cusco&rest=desconocido');
    act(() => result.current.changeScenario('500'));
    await waitFor(() => expect(result.current.scenario).toBe('500'));
    expect(result.current.location.search).toContain('q=cusco');
    act(() => result.current.changeScenario('normal'));
    await waitFor(() => expect(result.current.location.search).toBe('?q=cusco'));
  });
  it('oculta controles si el recurso no admite simulación', () => {
    const { container } = render(<DevelopmentControls resource={{}} protocol="REST" />);
    expect(container).toBeEmptyDOMElement();
  });
  it('cambia el escenario, actualiza y evita consultas duplicadas mientras carga', async () => {
    const changeScenario = jest.fn();
    const refetch = jest.fn();
    const resource = { scenario: 'normal', changeScenario, refetch, isFetching: false };
    const { rerender } = render(<DevelopmentControls resource={resource} protocol="GraphQL" allowEmpty={false} />);
    await userEvent.click(screen.getByText('Probar estados de GraphQL'));
    expect(screen.queryByRole('option', { name: 'Sin resultados' })).not.toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Datos parciales' })).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Respuesta de GraphQL' }), 'partial');
    expect(changeScenario).toHaveBeenCalledWith('partial');
    await userEvent.click(screen.getByRole('button', { name: 'Actualizar consulta' }));
    expect(refetch).toHaveBeenCalledTimes(1);
    rerender(<DevelopmentControls resource={{ ...resource, isFetching: true }} protocol="GraphQL" />);
    expect(screen.getByRole('button', { name: 'Actualizar consulta' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Actualizar consulta' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});

it('normaliza y recupera un fallo REST desde el hook de destinos en modo demo', async () => {
  const { result } = renderHook(() => useDestinations({ demo: true }), { wrapper: wrapper('/destinos?rest=500') });
  await waitFor(() => expect(result.current.isError).toBe(true));
  act(() => result.current.retry());
  await waitFor(() => expect(result.current.data).toHaveLength(6));
  expect(result.current.scenario).toBe('normal');
  expect(result.current.isError).toBe(false);
});

it('no expone simulaciones ni controles de desarrollo en producción', async () => {
  const original = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    await jest.isolateModulesAsync(async () => {
      const { useDemoScenario: productionScenario } = await import('../src/hooks/useDemoScenario.js');
      const { default: ProductionControls } = await import('../src/components/ServiceControls.jsx');
      expect(productionScenario('rest')).toEqual({ scenario: 'normal' });
      expect(ProductionControls({ resource: {}, protocol: 'REST' })).toBeNull();
    });
  } finally {
    process.env.NODE_ENV = original;
  }
});
