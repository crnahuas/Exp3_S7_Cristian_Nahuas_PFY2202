import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { useQuery } from '@apollo/client/react';
import { useTravelOptions } from '../src/hooks/useTravelOptions.js';
import { ApiError } from '../src/services/api.js';

// Aísla el límite de Apollo para reproducir respuestas y rechazos difíciles de
// producir desde HTTP. Las suites de integración verifican Apollo y MSW reales.
jest.mock('@apollo/client/react', () => ({ useQuery: jest.fn() }));
function Providers({ children }) { return <MemoryRouter>{children}</MemoryRouter>; }
beforeEach(() => useQuery.mockReturnValue({ loading: false, refetch: jest.fn().mockResolvedValue({}) }));
const open = (enabled = true) => renderHook(() => useTravelOptions('cusco', enabled), { wrapper: Providers });

describe('Contrato público del hook de alternativas de viaje', () => {
  it('informa una respuesta incompleta cuando Apollo termina sin datos ni error', () => {
    const { result } = open();
    expect(result.current.isError).toBe(true);
    expect(result.current.error.message).toContain('está incompleta');
    expect(result.current.data).toBeUndefined();
  });
  it('no informa errores ni carga para una consulta deshabilitada', () => {
    useQuery.mockReturnValue({ loading: true, data: { travelOptions: null } });
    const { result } = open(false);
    expect(result.current.isError).toBe(false);
    expect(result.current.isFetching).toBe(false);
    expect(result.current.data).toBeUndefined();
  });
  it.each([
    [{ errors: [{ extensions: { code: 'NOT_FOUND' } }] }, 404, 'no existe (404)'],
    [{ statusCode: 503 }, 503, 'No pudimos consultar'],
    [new Error('Sin conexión'), 0, 'No pudimos consultar'],
  ])('convierte los errores de Apollo en mensajes útiles (%j)', (error, status, text) => {
    useQuery.mockReturnValue({ loading: false, error });
    const { result } = open();
    expect(result.current.error).toBeInstanceOf(ApiError);
    expect(result.current.error.status).toBe(status);
    expect(result.current.error.message).toContain(text);
    expect(result.current.hasFallback).toBe(false);
  });
  it('conserva un error de dominio sin cambiar su mensaje', () => {
    const error = new ApiError('Fecha de salida no disponible', 400);
    useQuery.mockReturnValue({ loading: false, error });
    const { result } = open();
    expect(result.current.error).toBe(error);
  });
  it('absorbe los rechazos al actualizar y reintentar para evitar promesas sin manejar', async () => {
    const refetch = jest.fn().mockRejectedValue(new Error('Servicio desconectado'));
    useQuery.mockReturnValue({ loading: false, error: new Error('Red'), refetch });
    const { result } = open();
    await act(async () => {
      await expect(result.current.refetch()).resolves.toBeUndefined();
      await expect(result.current.retry()).resolves.toBeUndefined();
    });
    expect(refetch).toHaveBeenCalledTimes(2);
  });
});
