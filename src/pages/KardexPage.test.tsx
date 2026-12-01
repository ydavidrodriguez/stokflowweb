import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { KardexPage } from './KardexPage';
import { api } from '../api/client';
import { renderWithProviders } from '../test/renderWithProviders';

describe('KardexPage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('lista movimientos y permite filtrar por producto, tipo y fechas', async () => {
    vi.spyOn(api.productos, 'listar').mockResolvedValue([
      {
        id: 'p1',
        sku: 'SKU-1',
        nombre: 'Mouse',
        precioVenta: 100,
        costoPromedio: 50,
        stockActual: 10,
        stockMinimo: 2,
        activo: true,
        fechaCreacion: '2026-01-01T00:00:00Z',
      },
    ]);

    const spy = vi.spyOn(api.kardex, 'listar').mockResolvedValue([
      {
        id: 'm1',
        productoId: 'p1',
        productoSku: 'SKU-1',
        productoNombre: 'Mouse',
        tipoMovimiento: 'EntradaCompra',
        documentoTipo: 'Compra',
        documentoId: 'c1',
        documentoNumero: 'COM-0001',
        cantidad: 10,
        costoUnitario: 50,
        saldoAnterior: 0,
        saldoResultante: 10,
        fecha: '2026-01-01T12:00:00Z',
      },
      {
        id: 'm2',
        productoId: 'p1',
        productoSku: 'SKU-1',
        productoNombre: 'Mouse',
        tipoMovimiento: 'SalidaVenta',
        documentoTipo: 'Venta',
        documentoId: 'v1',
        documentoNumero: 'VEN-0001',
        cantidad: 2,
        costoUnitario: 50,
        saldoAnterior: 10,
        saldoResultante: 8,
        fecha: '2026-01-02T12:00:00Z',
      },
    ]);

    renderWithProviders(<KardexPage />);

    expect(await screen.findByText('COM-0001')).toBeInTheDocument();
    expect(screen.getByText('VEN-0001')).toBeInTheDocument();
    expect(screen.getByText('+10')).toBeInTheDocument();
    expect(screen.getByText('-2')).toBeInTheDocument();

    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'p1' } });
    fireEvent.change(selects[1], { target: { value: 'EntradaCompra' } });

    const dates = document.querySelectorAll('input[type="date"]');
    fireEvent.change(dates[0], { target: { value: '2026-01-01' } });
    fireEvent.change(dates[1], { target: { value: '2026-12-31' } });

    expect(spy).toHaveBeenCalled();
  });
});

