import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from './client';

function mockFetch(status: number, body?: unknown, ok = status >= 200 && status < 300) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok,
    status,
    json: body !== undefined ? vi.fn().mockResolvedValue(body) : vi.fn().mockRejectedValue(new Error('no json')),
  } as unknown as Response);
}

describe('api client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('invoca todos los endpoints correctamente', async () => {
    const spy = mockFetch(200, []);

    await api.dashboard.obtener('2026-01-01', '2026-12-31');
    await api.productos.listar('sku', true);
    await api.productos.crear({ sku: 'A', nombre: 'B', precioVenta: 10, stockMinimo: 1 });
    await api.productos.actualizar('1', { sku: 'A', nombre: 'B', precioVenta: 10, stockMinimo: 1 });
    await api.productos.cambiarEstado('1', false);

    await api.terceros.listar('doc', 'Proveedor', true);
    await api.terceros.crear({ documento: '1', nombre: 'N', tipo: 'Proveedor' });
    await api.terceros.actualizar('1', { documento: '1', nombre: 'N', tipo: 'Ambos' });
    await api.terceros.cambiarEstado('1', true);

    await api.compras.listar('Borrador', 'prov-1');
    await api.compras.crear({ proveedorId: 'p1', lineas: [] });
    await api.compras.actualizar('c1', { proveedorId: 'p1', lineas: [] });
    await api.compras.confirmar('c1');
    await api.compras.anular('c1', 'motivo');

    await api.ventas.listar('Confirmada', 'cli-1');
    await api.ventas.crear({ clienteId: 'cl1', lineas: [] });
    await api.ventas.actualizar('v1', { clienteId: 'cl1', lineas: [] });
    await api.ventas.confirmar('v1');
    await api.ventas.anular('v1', 'motivo');

    await api.kardex.listar('prod-1', 'EntradaCompra', '2026-01-01', '2026-12-31');

    expect(spy).toHaveBeenCalledTimes(20);
  });

  it('soporta 204 No Content en eliminar compra y venta', async () => {
    mockFetch(204, undefined, true);
    await expect(api.compras.eliminar('c1')).resolves.toBeUndefined();
    await expect(api.ventas.eliminar('v1')).resolves.toBeUndefined();
  });

  it('parsea errores RFC 7807 ProblemDetails (errors, detail, title y fallback)', async () => {
    mockFetch(400, { title: 'Validación', errors: { Sku: ['Obligatorio'] } }, false);
    await expect(api.productos.listar()).rejects.toMatchObject({
      status: 400,
      message: 'Obligatorio',
    });

    vi.restoreAllMocks();
    mockFetch(409, { title: 'Conflicto', detail: 'Stock insuficiente' }, false);
    await expect(api.ventas.confirmar('v1')).rejects.toThrow(ApiError);

    vi.restoreAllMocks();
    mockFetch(404, { title: 'No encontrado' }, false);
    await expect(api.productos.listar()).rejects.toMatchObject({
      status: 404,
      message: 'No encontrado',
    });

    vi.restoreAllMocks();
    mockFetch(500, undefined, false);
    await expect(api.productos.listar()).rejects.toMatchObject({
      status: 500,
      message: 'Error HTTP 500',
    });
  });
});

