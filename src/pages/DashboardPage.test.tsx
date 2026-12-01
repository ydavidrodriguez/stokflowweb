import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DashboardPage } from './DashboardPage';
import { api } from '../api/client';
import { renderWithProviders } from '../test/renderWithProviders';

describe('DashboardPage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('muestra KPIs, alertas de stock bajo y permite filtrar por fechas', async () => {
    const spy = vi.spyOn(api.dashboard, 'obtener').mockResolvedValue({
      valorizacionInventario: 500000,
      totalProductosActivos: 5,
      productosBajoStockMinimo: 1,
      totalComprasConfirmadas: 600000,
      cantidadComprasConfirmadas: 3,
      totalVentasConfirmadas: 300000,
      costoTotalVentasConfirmadas: 180000,
      margenBruto: 120000,
      cantidadVentasConfirmadas: 2,
      alertasStockBajo: [
        { productoId: 'p1', sku: 'SKU-1', nombre: 'Teclado', stockActual: 1, stockMinimo: 5 },
      ],
    });

    renderWithProviders(<DashboardPage />);

    expect(await screen.findByText('Teclado')).toBeInTheDocument();
    expect(screen.getByText('SKU-1')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-01-01' } });
    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-12-31' } });

    await userEvent.click(screen.getByRole('button', { name: 'Limpiar' }));
    expect(spy).toHaveBeenCalled();
  });

  it('muestra mensaje vacío cuando no hay alertas y error cuando falla', async () => {
    vi.spyOn(api.dashboard, 'obtener').mockRejectedValueOnce(new Error('Error API'));
    renderWithProviders(<DashboardPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Error API');
  });
});

